"""
AWS Lambda handler for /api/extract.

Extracts name and DOB from an Aadhaar card image, and account holder name,
IFSC code, and last 4 digits of the account number from a bank passbook image
using Amazon Textract.

Privacy by Design:
    - Any 12-digit number (Aadhaar / UID) is stripped immediately from all
      extracted text lines before parsing or returning.
    - When temporary S3 upload mode is used, objects are deleted in a
      `finally:` block immediately after Textract finishes.
    - Request bodies and extracted PII are never logged.
"""

import base64
import json
import logging
import os
import re
import sys
import uuid
from typing import Any, Dict, List, Optional, Tuple

# Ensure backend root is on sys.path when packaged for AWS Lambda (CodeUri: ../backend)
_BACKEND_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if _BACKEND_ROOT not in sys.path:
    sys.path.insert(0, _BACKEND_ROOT)

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

_default_local = "false" if os.environ.get("AWS_LAMBDA_FUNCTION_NAME") else "true"
LOCAL_MODE = os.environ.get("LOCAL_MODE", _default_local).lower() in ("1", "true", "yes")

CORS_HEADERS = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "OPTIONS,POST,GET",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
}

# Matches any 12-digit Aadhaar/UID number (plain, single/multi-space, or hyphenated)
AADHAAR_NUMBER_REGEX = re.compile(r"(?<!\d)\d{4}(?:\s*-\s*|\s+)?\d{4}(?:\s*-\s*|\s+)?\d{4}(?!\d)")

DOB_KEYWORD_REGEX = re.compile(
    r"(?:dob|d\.o\.b|date\s*of\s*birth|year\s*of\s*birth|yob|birth)\s*[:\-]?\s*(\d{2}[/\-.]\d{2}[/\-.]\d{4}|\d{4})",
    re.IGNORECASE,
)
DATE_REGEX = re.compile(r"\b(\d{2}[/\-.]\d{2}[/\-.]\d{4})\b")
IFSC_REGEX = re.compile(r"\b([A-Z]{4}[0O][A-Z0-9]{6})\b", re.IGNORECASE)
ACCOUNT_LABEL_REGEX = re.compile(
    r"(?:a/c\s*no|acc(?:ount)?\s*(?:no|number)|acct\s*no|sb\s*a/c)[:.\-\s]*([xX*\d\s\-]{4,24})",
    re.IGNORECASE,
)
ACCOUNT_ONLY_LABEL_REGEX = re.compile(
    r"(?:a/c\s*no|acc(?:ount)?\s*(?:no|number)|acct\s*no|sb\s*a/c)\b",
    re.IGNORECASE,
)
ACCOUNT_MASKED_REGEX = re.compile(r"[xX*]{4,14}[\s-]?(\d{4})\b")
ACCOUNT_DIGITS_REGEX = re.compile(r"(?<!\d)(\d{9,18})(?!\d)")
NAME_LABEL_REGEX = re.compile(
    r"^(?:account\s*holder(?:'s)?\s*name|holder\s*name|customer\s*name|a/c\s*name|name(?:\s*/\s*नाम)?)\s*[:\-]\s*(.+)$",
    re.IGNORECASE,
)
NAME_ONLY_LABEL_REGEX = re.compile(
    r"^(?:account\s*holder(?:'s)?\s*(?:name)?|holder\s*name|customer\s*name|a/c\s*name|name(?:\s*/\s*नाम)?)\s*[:\-]?$",
    re.IGNORECASE,
)

AADHAAR_NOISE_PHRASES = (
    "government of india",
    "govt of india",
    "unique identification authority",
    "date of birth",
    "year of birth",
    "help@uidai",
    "www.uidai",
    "sample dummy",
    "dummy data",
    "aadhaar card",
    "aadhar card",
    "जन्म तिथि",
    "भारत सरकार",
    "आधार",
    "नाम",
    "जन्म",
    "तिथि",
)
AADHAAR_NOISE_WORD_RE = re.compile(
    r"\b(?:uidai|aadhaar|aadhar|enrollment|enrolment|male|female|transgender|"
    r"address|vid|to|dob|d\.o\.b|yob|birth|name|govt|government|india|"
    r"sample|dummy|card|authority|unique|identification|download|issue)\b",
    re.IGNORECASE,
)

MOCK_PRESETS = {
    "green": {
        "aadhaar": {"name": "PRIYA SHARMA", "dob": "14/05/2003"},
        "bank": {"name": "SMT PRIYA SHARMA", "ifsc": "SBIN0001109", "account_no_last4": "7842"},
        "confidence": {"aadhaar_name": 99.1, "aadhaar_dob": 98.7, "bank_name": 98.4, "ifsc": 99.5, "account_no_last4": 98.9},
    },
    "amber": {
        "aadhaar": {"name": "RAHUL KUMAR", "dob": "15/08/2002"},
        "bank": {"name": "R. KUMAR", "ifsc": "HDFC0002345", "account_no_last4": "4521"},
        "confidence": {"aadhaar_name": 98.2, "aadhaar_dob": 97.5, "bank_name": 96.4, "ifsc": 99.1, "account_no_last4": 97.8},
    },
    "red": {
        "aadhaar": {"name": "ANITA KUMARI DEVI", "dob": "22/11/2001"},
        "bank": {"name": "SURESH PRASAD", "ifsc": "PUNB0123400", "account_no_last4": "9013"},
        "confidence": {"aadhaar_name": 97.9, "aadhaar_dob": 97.1, "bank_name": 96.8, "ifsc": 98.9, "account_no_last4": 97.2},
    },
}


def strip_aadhaar_numbers(text: str, replacement: str = "[REDACTED]") -> str:
    """Immediately strip any 12-digit Aadhaar-like numbers from text."""
    if not text:
        return ""
    return AADHAAR_NUMBER_REGEX.sub(replacement, text)


def _sanitize_bank_line(text: str) -> str:
    """
    Mask full account numbers down to XXXX<last4> on labeled account lines,
    and immediately redact any 12-digit Aadhaar-like numbers elsewhere.
    """
    if not text:
        return ""
    lower = text.lower()
    if "aadhaar" not in lower and "aadhar" not in lower and "uid" not in lower:
        def _mask_acc(match: re.Match) -> str:
            raw_val = match.group(1)
            # Never treat 4-4-4 Aadhaar format as a bank account number
            if re.search(r"\d{4}(?:\s*-\s*|\s+)\d{4}(?:\s*-\s*|\s+)\d{4}", raw_val):
                return "[REDACTED]"
            digits = re.sub(r"\D", "", raw_val)
            if len(digits) >= 4:
                return f"A/C No: XXXX{digits[-4:]}"
            return match.group(0)

        text = ACCOUNT_LABEL_REGEX.sub(_mask_acc, text)
    return strip_aadhaar_numbers(text)


def _strip_data_url_prefix(b64_str: str) -> bytes:
    """Decode base64 image string, stripping optional data URL prefix."""
    if not b64_str:
        return b""
    if "," in b64_str and b64_str.strip().startswith("data:"):
        b64_str = b64_str.split(",", 1)[1]
    return base64.b64decode(b64_str)


def _run_textract(image_bytes: bytes, doc_type: str = "aadhaar") -> List[Tuple[str, float]]:
    """
    Call Amazon Textract detect_document_text on image bytes.

    If UPLOAD_BUCKET is configured, uploads temporarily to S3 and deletes the
    object in a finally block right after Textract finishes.
    """
    region = os.environ.get("AWS_REGION") or os.environ.get("AWS_DEFAULT_REGION", "ap-south-1")
    textract = __import__("boto3").client("textract", region_name=region)
    bucket = (os.environ.get("UPLOAD_BUCKET") or os.environ.get("UPLOADS_BUCKET", "")).strip()

    if bucket:
        s3 = __import__("boto3").client("s3", region_name=region)
        key = f"tmp-extract/{uuid.uuid4().hex}.jpg"
        try:
            s3.put_object(Bucket=bucket, Key=key, Body=image_bytes)
            response = textract.detect_document_text(
                Document={"S3Object": {"Bucket": bucket, "Name": key}}
            )
        finally:
            try:
                s3.delete_object(Bucket=bucket, Key=key)
            except Exception:
                logger.warning("Failed to delete temporary S3 upload object.")
    else:
        response = textract.detect_document_text(Document={"Bytes": image_bytes})

    lines: List[Tuple[str, float]] = []
    for block in response.get("Blocks", []):
        if block.get("BlockType") == "LINE":
            raw_text = block.get("Text", "")
            # Privacy guard: strip any 12-digit number immediately
            safe_text = (
                _sanitize_bank_line(raw_text)
                if doc_type == "bank"
                else strip_aadhaar_numbers(raw_text)
            ).strip()
            conf = float(block.get("Confidence", 0.0))
            if safe_text:
                lines.append((safe_text, conf))
    return lines


def _is_likely_person_name(line: str) -> bool:
    """Heuristic check whether an OCR line looks like a person's name."""
    cleaned = line.strip()
    if not cleaned or len(cleaned) < 2 or len(cleaned) > 60:
        return False
    lower = cleaned.lower()
    if "[redacted]" in lower:
        return False
    if any(phrase in lower for phrase in AADHAAR_NOISE_PHRASES):
        return False
    if AADHAAR_NOISE_WORD_RE.search(cleaned):
        return False
    if re.search(r"\d", cleaned):
        return False
    alpha_chars = sum(1 for c in cleaned if c.isalpha())
    return alpha_chars >= 2 and alpha_chars / max(len(cleaned.replace(" ", "")), 1) >= 0.7


def parse_aadhaar_lines(lines: List[Tuple[str, float]]) -> Dict[str, Any]:
    """
    Parse extracted Textract lines from an Aadhaar card.

    Extracts name (typically the line above DOB, or labeled Name:) and DOB,
    ensuring all 12-digit numbers are stripped.
    """
    sanitized = [(strip_aadhaar_numbers(t), c) for t, c in lines]

    dob = ""
    dob_conf = 0.0
    dob_idx = -1

    for idx, (text, conf) in enumerate(sanitized):
        m = DOB_KEYWORD_REGEX.search(text)
        if m:
            dob = m.group(1).replace(".", "/")
            dob_conf = conf
            dob_idx = idx
            break
        m_date = DATE_REGEX.search(text)
        if m_date:
            dob = m_date.group(1).replace(".", "/")
            dob_conf = conf
            dob_idx = idx
            break

    name = ""
    name_conf = 0.0

    # First check explicit "Name:" label (same line or next line)
    for idx, (text, conf) in enumerate(sanitized):
        m_name = NAME_LABEL_REGEX.match(text)
        if m_name and _is_likely_person_name(m_name.group(1)):
            name = m_name.group(1).strip()
            name_conf = conf
            break
        if NAME_ONLY_LABEL_REGEX.match(text) and idx + 1 < len(sanitized):
            next_text, next_conf = sanitized[idx + 1]
            if _is_likely_person_name(next_text):
                name = next_text.strip()
                name_conf = next_conf
                break

    # Otherwise search lines immediately above DOB
    if not name and dob_idx > 0:
        for back in range(dob_idx - 1, max(-1, dob_idx - 4), -1):
            candidate, conf = sanitized[back]
            if _is_likely_person_name(candidate):
                name = candidate.strip()
                name_conf = conf
                break

    # Fallback: first likely person name line on the card
    if not name:
        for candidate, conf in sanitized:
            if _is_likely_person_name(candidate):
                name = candidate.strip()
                name_conf = conf
                break

    return {
        "name": name,
        "dob": dob,
        "confidence": {
            "aadhaar_name": round(name_conf, 1),
            "aadhaar_dob": round(dob_conf, 1),
        },
    }


def parse_bank_lines(lines: List[Tuple[str, float]]) -> Dict[str, Any]:
    """
    Parse extracted Textract lines from a bank passbook or cheque.

    Extracts account holder name, IFSC code, and last 4 digits of account number.
    """
    sanitized = [(_sanitize_bank_line(t), c) for t, c in lines]

    ifsc = ""
    ifsc_conf = 0.0
    acc_last4 = ""
    acc_conf = 0.0
    name = ""
    name_conf = 0.0

    for idx, (text, conf) in enumerate(sanitized):
        text_for_acc = IFSC_REGEX.sub(" ", text)
        if not ifsc:
            m_ifsc = IFSC_REGEX.search(text.upper())
            if m_ifsc:
                raw_ifsc = m_ifsc.group(1).upper()
                # Normalize 5th char 'O' OCR misread to '0'
                ifsc = raw_ifsc[:4] + "0" + raw_ifsc[5:]
                ifsc_conf = conf

        if not acc_last4:
            m_acc = ACCOUNT_LABEL_REGEX.search(text_for_acc)
            if m_acc:
                digits = re.sub(r"\D", "", m_acc.group(1))
                if len(digits) >= 4:
                    acc_last4 = digits[-4:]
                    acc_conf = conf
            if not acc_last4:
                m_masked = ACCOUNT_MASKED_REGEX.search(text_for_acc)
                if m_masked:
                    acc_last4 = m_masked.group(1)
                    acc_conf = conf
            if not acc_last4:
                m_digits = ACCOUNT_DIGITS_REGEX.search(text_for_acc.replace(" ", ""))
                if m_digits:
                    acc_last4 = m_digits.group(1)[-4:]
                    acc_conf = conf
            if not acc_last4 and ACCOUNT_ONLY_LABEL_REGEX.search(text_for_acc) and idx + 1 < len(sanitized):
                next_text, next_conf = sanitized[idx + 1]
                # Strip IFSC token from next line before looking for account number
                next_clean = IFSC_REGEX.sub(" ", next_text)
                m_next_masked = ACCOUNT_MASKED_REGEX.search(next_clean)
                if m_next_masked:
                    acc_last4 = m_next_masked.group(1)
                    acc_conf = next_conf
                else:
                    m_next_digits = ACCOUNT_DIGITS_REGEX.search(next_clean.replace(" ", ""))
                    if m_next_digits:
                        acc_last4 = m_next_digits.group(1)[-4:]
                        acc_conf = next_conf

        if not name:
            m_name = NAME_LABEL_REGEX.match(text)
            if m_name:
                val = m_name.group(1).strip()
                if val and not re.search(r"\d", val):
                    name = val
                    name_conf = conf
                elif idx + 1 < len(sanitized) and _is_likely_person_name(sanitized[idx + 1][0]):
                    name = sanitized[idx + 1][0].strip()
                    name_conf = sanitized[idx + 1][1]
            elif NAME_ONLY_LABEL_REGEX.match(text) and idx + 1 < len(sanitized):
                next_text, next_conf = sanitized[idx + 1]
                if _is_likely_person_name(next_text):
                    name = next_text.strip()
                    name_conf = next_conf

    # Fallback: detect titled name (Mr/Mrs/Shri/Smt/Kumari) if no explicit Name label
    if not name:
        title_re = re.compile(r"^(?:mr|mrs|ms|shri|smt|kumari|sri|dr)\.?\s+([A-Za-z\s.]+)$", re.IGNORECASE)
        for text, conf in sanitized:
            if title_re.match(text.strip()):
                name = text.strip()
                name_conf = conf
                break

    return {
        "name": name,
        "ifsc": ifsc,
        "account_no_last4": acc_last4,
        "confidence": {
            "bank_name": round(name_conf, 1),
            "ifsc": round(ifsc_conf, 1),
            "account_no_last4": round(acc_conf, 1),
        },
    }


def process_extract(payload: Dict[str, Any]) -> Dict[str, Any]:
    """
    Core document extraction routine used by both FastAPI and Lambda.

    Args:
        payload: Dict with language, aadhaar_image (base64), bank_image (base64),
                 and optional sample_preset ('green'|'amber'|'red') in LOCAL_MODE.

    Returns:
        Dict: {aadhaar: {name, dob}, bank: {name, ifsc, account_no_last4},
               confidence: {...}, privacy: {aadhaar_digits_stripped: True}}
    """
    preset = str(payload.get("sample_preset", "")).lower().strip()

    if LOCAL_MODE:
        selected = MOCK_PRESETS.get(preset, MOCK_PRESETS["amber"])
        logger.info("Processed /extract in LOCAL_MODE (preset=%s).", preset or "default")
        return {
            "aadhaar": dict(selected["aadhaar"]),
            "bank": dict(selected["bank"]),
            "confidence": dict(selected["confidence"]),
            "privacy": {"aadhaar_digits_stripped": True},
        }

    aadhaar_b64 = payload.get("aadhaar_image", "")
    bank_b64 = payload.get("bank_image", "")

    aadhaar_parsed = {"name": "", "dob": "", "confidence": {"aadhaar_name": 0.0, "aadhaar_dob": 0.0}}
    bank_parsed = {"name": "", "ifsc": "", "account_no_last4": "", "confidence": {"bank_name": 0.0, "ifsc": 0.0, "account_no_last4": 0.0}}

    if aadhaar_b64:
        aadhaar_bytes = _strip_data_url_prefix(aadhaar_b64)
        aadhaar_lines = _run_textract(aadhaar_bytes, doc_type="aadhaar")
        aadhaar_parsed = parse_aadhaar_lines(aadhaar_lines)

    if bank_b64:
        bank_bytes = _strip_data_url_prefix(bank_b64)
        bank_lines = _run_textract(bank_bytes, doc_type="bank")
        bank_parsed = parse_bank_lines(bank_lines)

    logger.info("Processed /extract via Textract successfully.")

    confidence = {}
    confidence.update(aadhaar_parsed["confidence"])
    confidence.update(bank_parsed["confidence"])

    return {
        "aadhaar": {
            "name": aadhaar_parsed["name"],
            "dob": aadhaar_parsed["dob"],
        },
        "bank": {
            "name": bank_parsed["name"],
            "ifsc": bank_parsed["ifsc"],
            "account_no_last4": bank_parsed["account_no_last4"],
        },
        "confidence": confidence,
        "privacy": {"aadhaar_digits_stripped": True},
    }


def _is_apigw_event(event: Dict[str, Any]) -> bool:
    """Return True if event originates from AWS API Gateway (v1 or HTTP API v2)."""
    return isinstance(event, dict) and (
        "requestContext" in event
        or ("body" in event and isinstance(event.get("body"), str))
    )


def _parse_apigw_body(event: Dict[str, Any]) -> Dict[str, Any]:
    """Decode JSON body from API Gateway event."""
    raw_body = event.get("body") or "{}"
    if event.get("isBase64Encoded"):
        raw_body = base64.b64decode(raw_body).decode("utf-8")
    return json.loads(raw_body) if raw_body else {}


def lambda_handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """
    AWS Lambda entrypoint for /api/extract.

    Supports both direct dictionary invocation and API Gateway HTTP API v2 events.
    """
    is_apigw = _is_apigw_event(event)

    if is_apigw:
        method = (
            event.get("requestContext", {}).get("http", {}).get("method")
            or event.get("httpMethod", "POST")
        ).upper()
        if method == "OPTIONS":
            return {"statusCode": 200, "headers": CORS_HEADERS, "body": ""}
        try:
            payload = _parse_apigw_body(event)
        except Exception:
            logger.warning("Invalid JSON payload received on /extract.")
            return {
                "statusCode": 400,
                "headers": CORS_HEADERS,
                "body": json.dumps({"error": "Invalid JSON request body"}),
            }
    else:
        payload = event or {}

    try:
        result = process_extract(payload)
        if is_apigw:
            return {
                "statusCode": 200,
                "headers": CORS_HEADERS,
                "body": json.dumps(result),
            }
        return result
    except Exception:
        logger.exception("Error processing /extract request.")
        if is_apigw:
            return {
                "statusCode": 500,
                "headers": CORS_HEADERS,
                "body": json.dumps({"error": "Document extraction failed"}),
            }
        raise
