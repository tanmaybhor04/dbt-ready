"""
AWS Lambda handler for /api/verdict (and /api/stats, /api/batch-check, /api/health).

Evaluates DBT scholarship readiness by running:
    - Name matching (Aadhaar vs bank passbook)
    - IFSC code validation and bank lookup
    - Account number validation (last 4 digits or full 9-18 digits)
    - Date of birth consistency check
    - Self-declared account/seeding status checks

Uses Amazon Bedrock (Claude) for plain-language explanations and bank letters
with automatic template fallback from the knowledge base, Amazon Translate for
Hindi support, Amazon Polly for MP3 audio synthesis, and DynamoDB for anonymous
aggregate counters.
"""

import base64
import csv
import datetime
import io
import json
import logging
import os
import sys
import threading
import urllib.parse
from typing import Any, Dict, List, Optional, Tuple

# Ensure backend root is on sys.path when packaged for AWS Lambda (CodeUri: ../backend)
_BACKEND_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if _BACKEND_ROOT not in sys.path:
    sys.path.insert(0, _BACKEND_ROOT)

from extract.handler import strip_aadhaar_numbers
from matching.engine import match_names
from matching.knowledge_base import get_fix_steps, get_rejection_reason
from matching.scholarships import search_scholarships
from matching.validators import (
    _parse_dob,
    check_dob_consistency,
    parse_annual_income,
    validate_account_last4,
    validate_ifsc,
    validate_income_certificate_date,
)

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

# Thread-safe in-memory fallback counters (real counts only, starting at 0)
_STATS_LOCK = threading.Lock()
_IN_MEMORY_STATS: Dict[str, Any] = {
    "total_checks": 0,
    "green_count": 0,
    "amber_count": 0,
    "red_count": 0,
    "top_issue_counts": {},
}


def _get_aws_region(env_var: str = "AWS_REGION") -> str:
    """Resolve AWS region without relying on custom reserved env overrides."""
    return (
        os.environ.get(env_var)
        or os.environ.get("AWS_REGION")
        or os.environ.get("AWS_DEFAULT_REGION")
        or "ap-south-1"
    )


def _normalize_bool_or_unknown(val: Any) -> Optional[bool]:
    """
    Parse boolean or 'unknown' / None values from self-declared questions.

    Returns:
        True, False, or None (meaning 'I don't know').
    """
    if val is None:
        return None
    if isinstance(val, bool):
        return val
    if isinstance(val, str):
        lowered = val.strip().lower()
        if lowered in ("true", "yes", "1", "y"):
            return True
        if lowered in ("false", "no", "0", "n"):
            return False
        return None
    return bool(val)


def _record_anonymous_stats(overall: str, issue_codes: List[str]) -> None:
    """
    Increment real anonymous counters in memory and (if configured) DynamoDB.
    Never stores any PII.
    """
    with _STATS_LOCK:
        _IN_MEMORY_STATS["total_checks"] += 1
        key = f"{overall}_count"
        if key in _IN_MEMORY_STATS:
            _IN_MEMORY_STATS[key] += 1
        for code in issue_codes:
            _IN_MEMORY_STATS["top_issue_counts"][code] = (
                _IN_MEMORY_STATS["top_issue_counts"].get(code, 0) + 1
            )

    table_name = os.environ.get("STATS_TABLE", "").strip()
    if LOCAL_MODE or not table_name:
        return

    try:
        dynamodb = __import__("boto3").client("dynamodb", region_name=_get_aws_region())
        dynamodb.update_item(
            TableName=table_name,
            Key={"stat_key": {"S": "global"}},
            UpdateExpression=(
                "ADD total_checks :one, #overall_attr :one"
            ),
            ExpressionAttributeNames={"#overall_attr": f"{overall}_count"},
            ExpressionAttributeValues={":one": {"N": "1"}},
        )
        for code in set(issue_codes):
            dynamodb.update_item(
                TableName=table_name,
                Key={"stat_key": {"S": f"issue#{code}"}},
                UpdateExpression="ADD issue_count :one",
                ExpressionAttributeValues={":one": {"N": "1"}},
            )
    except Exception:
        logger.warning("Failed to update DynamoDB anonymous stats counter.")


def get_anonymous_stats() -> Dict[str, Any]:
    """
    Retrieve real anonymous aggregate counters.

    Returns real counts from DynamoDB when STATS_TABLE is configured in AWS mode,
    otherwise returns real in-memory session counts. Never fabricates numbers.
    """
    table_name = os.environ.get("STATS_TABLE", "").strip()
    if not LOCAL_MODE and table_name:
        try:
            dynamodb = __import__("boto3").client("dynamodb", region_name=_get_aws_region())
            resp = dynamodb.scan(TableName=table_name)
            items = resp.get("Items", [])
            result = {
                "total_checks": 0,
                "green_count": 0,
                "amber_count": 0,
                "red_count": 0,
                "top_issue_counts": {},
            }
            for item in items:
                sk = item.get("stat_key", {}).get("S", "")
                if sk == "global":
                    result["total_checks"] = int(item.get("total_checks", {}).get("N", "0"))
                    result["green_count"] = int(item.get("green_count", {}).get("N", "0"))
                    result["amber_count"] = int(item.get("amber_count", {}).get("N", "0"))
                    result["red_count"] = int(item.get("red_count", {}).get("N", "0"))
                elif sk.startswith("issue#"):
                    code = sk.split("issue#", 1)[1]
                    result["top_issue_counts"][code] = int(item.get("issue_count", {}).get("N", "0"))
            return result
        except Exception:
            logger.warning("Failed to read DynamoDB stats; returning in-memory counters.")

    with _STATS_LOCK:
        return {
            "total_checks": _IN_MEMORY_STATS["total_checks"],
            "green_count": _IN_MEMORY_STATS["green_count"],
            "amber_count": _IN_MEMORY_STATS["amber_count"],
            "red_count": _IN_MEMORY_STATS["red_count"],
            "top_issue_counts": dict(_IN_MEMORY_STATS["top_issue_counts"]),
        }


def _build_template_explanation(
    overall: str,
    checks: List[Dict[str, Any]],
    language: str,
) -> str:
    """Generate a deterministic, clear explanation using the knowledge base."""
    lang = "hi" if language == "hi" else "en"
    issues = [c for c in checks if c["status"] != "green"]

    if overall == "green":
        if lang == "hi":
            return (
                "अच्छी खबर! आपके आधार और बैंक पासबुक की सभी जांच पूरी हो गई हैं और "
                "कोई बड़ी समस्या नहीं मिली। आपका छात्रवृत्ति DBT भुगतान सफल होने की "
                "पूरी संभावना है। कृपया बैंक से NPCI मैपर स्थिति की पुष्टि बनाए रखें।"
            )
        return (
            "Good news! All verified details between your Aadhaar and bank passbook "
            "look consistent, and no blocking issues were found. Your scholarship DBT "
            "payment is ready to succeed. Keep your account active with periodic transactions."
        )

    if lang == "hi":
        intro = (
            "आपकी छात्रवृत्ति DBT पेमेंट में कुछ समस्याएं मिली हैं जिन्हें ठीक करना ज़रूरी है:"
            if overall == "red"
            else "कुछ छोटे अंतर मिले हैं जो छात्रवृत्ति DBT पेमेंट में देरी कर सकते हैं:"
        )
        lines = [intro]
        for idx, issue in enumerate(issues, 1):
            kb_code = issue.get("kb_code") or issue["reason_code"]
            reason = get_rejection_reason(kb_code)
            lines.append(f"{idx}. {reason['title_hi']}: {reason['description_hi']}")
        return "\n".join(lines)

    intro = (
        "Action required: we found blocking issue(s) that will likely cause your scholarship DBT payment to fail:"
        if overall == "red"
        else "Attention needed: we found minor discrepancy(s) that could delay or flag your scholarship DBT payment:"
    )
    lines = [intro]
    for idx, issue in enumerate(issues, 1):
        kb_code = issue.get("kb_code") or issue["reason_code"]
        reason = get_rejection_reason(kb_code)
        lines.append(f"{idx}. {reason['title_en']}: {reason['description_en']}")
    return "\n".join(lines)


def _build_template_bank_letter(
    overall: str,
    aadhaar_name: str,
    bank_name: str,
    ifsc: str,
    account_last4: str,
    bank_org_name: str,
    checks: List[Dict[str, Any]],
    language: str = "en",
    branch: str = "",
    city: str = "",
    state: str = "",
) -> str:
    """Build a formal bank branch request letter in English or Hindi from detected issues."""
    today = datetime.date.today().strftime("%d %B %Y")
    issues = [c for c in checks if c["status"] != "green"]
    masked_acc = f"XXXX{account_last4}" if account_last4 else "XXXXXXXX"
    branch_bank = bank_org_name or ("बैंक" if language == "hi" else "Bank")
    branch_location_parts = [p for p in (branch, city, state) if p]
    branch_line = (
        f"{', '.join(branch_location_parts)}\n" if branch_location_parts else ""
    )
    applicant = aadhaar_name or bank_name or ("छात्र आवेदक" if language == "hi" else "Student Applicant")

    if language == "hi":
        hi_bullets: List[str] = []
        for c in issues:
            kb_code = c.get("kb_code") or c["reason_code"]
            if kb_code == "NAME_MISMATCH":
                hi_bullets.append(
                    f"- मेरे बैंक खाते में खाताधारक का नाम '{bank_name or 'वर्तमान रिकॉर्ड'}' से सुधारकर "
                    f"आधार कार्ड के अनुसार '{aadhaar_name or 'आधार के अनुसार'}' किया जाए।"
                )
            elif kb_code in ("AADHAAR_NOT_SEEDED", "NPCI_NOT_MAPPED"):
                hi_bullets.append(
                    "- मेरे इस बैंक खाते से आधार कार्ड को लिंक (सीड) किया जाए और NPCI DBT मैपर अपडेट किया जाए।"
                )
            elif kb_code == "ACCOUNT_INACTIVE":
                hi_bullets.append(
                    "- मेरे निष्क्रिय/डॉर्मेंट बचत खाते को पुनः सक्रिय (Activate) किया जाए और लंबित KYC पूरी की जाए।"
                )
            elif kb_code == "MOBILE_NOT_LINKED":
                hi_bullets.append(
                    "- इस बैंक खाते में मेरा सक्रिय मोबाइल नंबर लिंक/अपडेट किया जाए।"
                )
            elif kb_code == "DOB_MISMATCH":
                hi_bullets.append(
                    "- बैंक के KYC रिकॉर्ड में मेरी जन्म तिथि (DOB) को आधार कार्ड के अनुसार सुधारा जाए।"
                )
            elif kb_code in ("IFSC_INVALID", "BANK_BRANCH_MISMATCH", "IFSC_BRANCH_NOT_FOUND"):
                hi_bullets.append(
                    f"- मेरी शाखा का वर्तमान सक्रिय IFSC कोड सत्यापित किया जाए (वर्तमान में '{ifsc or 'उपलब्ध नहीं'}')।"
                )
            elif kb_code == "ACCOUNT_NOT_OWN_NAME":
                hi_bullets.append(
                    "- छात्रवृत्ति DBT के लिए केवल मेरे अपने नाम पर व्यक्तिगत बचत खाता खोलने/पुष्टि करने में सहायता की जाए।"
                )
            elif kb_code == "ACCOUNT_NUMBER_INVALID":
                hi_bullets.append(
                    "- मेरी पासबुक पर पूर्ण और वैध बैंक खाता संख्या सत्यापित की जाए।"
                )

        if not hi_bullets:
            hi_bullets.append(
                "- कृपया पुष्टि करें कि सरकारी छात्रवृत्ति (DBT) प्राप्त करने के लिए मेरा आधार सीडिंग और NPCI DBT मैपिंग सक्रिय है।"
            )

        hi_actions = "\n".join(hi_bullets)
        return (
            f"दिनांक: {today}\n\n"
            f"सेवा में,\n"
            f"शाखा प्रबंधक महोदय,\n"
            f"{branch_bank}\n"
            f"{branch_line}"
            f"(IFSC: {ifsc or 'उपलब्ध नहीं'})\n\n"
            f"विषय: छात्रवृत्ति DBT भुगतान हेतु बचत खाता {masked_acc} के विवरण सुधार / सत्यापन के संबंध में।\n\n"
            f"महोदय / महोदया,\n\n"
            f"सविनय निवेदन है कि मैं आपकी शाखा में बचत खाता (खाता संख्या के अंतिम 4 अंक: {masked_acc}) का खाताधारक विद्यार्थी हूँ। "
            f"मैंने सरकारी छात्रवृत्ति (Direct Benefit Transfer / PFMS) के लिए आवेदन किया है। "
            f"मेरी छात्रवृत्ति राशि बिना किसी रुकावट के प्राप्त हो सके, इसके लिए कृपया मेरे खाते में निम्नलिखित सुधार/अपडेट करने की कृपा करें:\n\n"
            f"{hi_actions}\n\n"
            f"सत्यापन हेतु मैं अपने आधार कार्ड और बैंक पासबुक की छायाप्रति संलग्न कर रहा/रही हूँ। "
            f"कृपया इस अनुरोध पर शीघ्र कार्यवाही करें और NPCI DBT मैपिंग सक्रिय होने की पुष्टि करें।\n\n"
            f"धन्यवाद सहित,\n\n"
            f"भवदीय,\n"
            f"{applicant}\n"
            f"खाता संख्या (अंतिम 4 अंक): {masked_acc}\n"
            f"हस्ताक्षर: ____________________\n"
        )

    action_bullets: List[str] = []
    for c in issues:
        kb_code = c.get("kb_code") or c["reason_code"]
        if kb_code == "NAME_MISMATCH":
            action_bullets.append(
                f"- Update/correct my account holder name from '{bank_name or 'current record'}' "
                f"to '{aadhaar_name or 'as per Aadhaar'}' to match my Aadhaar card."
            )
        elif kb_code in ("AADHAAR_NOT_SEEDED", "NPCI_NOT_MAPPED"):
            action_bullets.append(
                "- Seed my Aadhaar with this bank account and update my NPCI DBT mapper status."
            )
        elif kb_code == "ACCOUNT_INACTIVE":
            action_bullets.append(
                "- Reactivate my dormant/inactive savings account and complete any pending KYC."
            )
        elif kb_code == "MOBILE_NOT_LINKED":
            action_bullets.append(
                "- Link/update my active mobile number with this bank account."
            )
        elif kb_code == "DOB_MISMATCH":
            action_bullets.append(
                "- Correct my Date of Birth in bank KYC records to match my Aadhaar card."
            )
        elif kb_code in ("IFSC_INVALID", "BANK_BRANCH_MISMATCH", "IFSC_BRANCH_NOT_FOUND"):
            action_bullets.append(
                f"- Confirm the current active IFSC code for my branch (currently noted as '{ifsc or 'N/A'}')."
            )
        elif kb_code == "ACCOUNT_NOT_OWN_NAME":
            action_bullets.append(
                "- Assist me in opening/confirming an individual account solely in my own name for scholarship DBT."
            )
        elif kb_code == "ACCOUNT_NUMBER_INVALID":
            action_bullets.append(
                "- Verify and provide my complete valid bank account number on my passbook."
            )

    if not action_bullets:
        action_bullets.append(
            "- Confirm that my Aadhaar seeding and NPCI DBT mapping are active for receiving government scholarship funds."
        )

    actions_text = "\n".join(action_bullets)

    return (
        f"Date: {today}\n\n"
        f"To,\n"
        f"The Branch Manager,\n"
        f"{branch_bank}\n"
        f"{branch_line}"
        f"(IFSC: {ifsc or 'N/A'})\n\n"
        f"Subject: Request for correction/DBT readiness of Savings Account {masked_acc} for Scholarship Payment\n\n"
        f"Respected Sir/Madam,\n\n"
        f"I am a student holding a savings bank account (Account ending in {masked_acc}) at your branch. "
        f"I have applied for a government scholarship disbursed via Direct Benefit Transfer (DBT / PFMS). "
        f"To ensure my scholarship payment does not fail, I kindly request you to complete the following update(s) in my account:\n\n"
        f"{actions_text}\n\n"
        f"I am enclosing copies of my Aadhaar card and bank passbook for verification. "
        f"Kindly process this request at the earliest and confirm once NPCI DBT mapping is active.\n\n"
        f"Thanking you,\n\n"
        f"Yours faithfully,\n"
        f"{applicant}\n"
        f"Account No. (Last 4 digits): {masked_acc}\n"
        f"Signature: ____________________\n"
    )


def _parse_bedrock_json(text: str) -> Optional[Tuple[str, str]]:
    """Parse JSON `{explanation, bank_letter}` from Bedrock text output."""
    cleaned = (text or "").strip()
    if "```" in cleaned:
        parts = cleaned.split("```")
        if len(parts) >= 2:
            cleaned = parts[1]
            if cleaned.startswith("json"):
                cleaned = cleaned[4:]
            cleaned = cleaned.strip()
    parsed = json.loads(cleaned)
    exp = str(parsed.get("explanation", "")).strip()
    letter = str(parsed.get("bank_letter", "")).strip()
    if exp and letter:
        return exp, letter
    return None


def _generate_with_bedrock(
    overall: str,
    checks: List[Dict[str, Any]],
    bank_org_name: str,
    ifsc: str,
    account_last4: str,
    aadhaar_name: str,
    bank_name: str,
    language: str = "en",
) -> Optional[Tuple[str, str]]:
    """
    Call Amazon Bedrock (Converse API with invoke_model fallback) to generate a
    plain-language explanation and bank letter. Tries BEDROCK_MODEL_ID first,
    then falls back to Amazon Nova Lite inference profiles before returning None
    so the caller can use deterministic knowledge-base templates.
    """
    primary_model = os.environ.get(
        "BEDROCK_MODEL_ID", "anthropic.claude-3-haiku-20240307-v1:0"
    ).strip()
    candidate_models: List[str] = []
    for mid in (primary_model, "apac.amazon.nova-lite-v1:0", "amazon.nova-lite-v1:0"):
        if mid and mid not in candidate_models:
            candidate_models.append(mid)

    region = _get_aws_region("BEDROCK_REGION")

    # Build sanitized check summary (avoid sending unnecessary sensitive values)
    issue_summaries = [
        {
            "check": c["id"],
            "status": c["status"],
            "reason_code": c["reason_code"],
        }
        for c in checks
    ]

    lang_instruction = (
        "Write both 'explanation' and 'bank_letter' in simple, natural Hindi (Devanagari script)."
        if language == "hi"
        else "Write both 'explanation' and 'bank_letter' in plain, supportive English."
    )

    prompt = (
        "You are helping an Indian college student verify if their scholarship Direct Benefit Transfer (DBT) "
        "will succeed. Based on the check summary below, return ONLY valid JSON with two keys:\n"
        '1. "explanation": A concise, supportive explanation (3-5 sentences) of what passed, '
        "what could fail, and the exact top actions to take.\n"
        '2. "bank_letter": A formal letter to the Branch Manager requesting the required fixes.\n'
        f"{lang_instruction}\n\n"
        f"Overall verdict: {overall.upper()}\n"
        f"Bank: {bank_org_name or 'Bank'} (IFSC: {ifsc or 'N/A'}, Account ending: {account_last4 or 'XXXX'})\n"
        f"Aadhaar Name: {aadhaar_name or 'Student'}\n"
        f"Passbook Name: {bank_name or 'Student'}\n"
        f"Checks: {json.dumps(issue_summaries)}\n"
    )

    try:
        bedrock = __import__("boto3").client("bedrock-runtime", region_name=region)
    except Exception:
        logger.warning("Failed to initialize Bedrock client; falling back to templates.")
        return None

    for model_id in candidate_models:
        if hasattr(bedrock, "converse"):
            try:
                resp = bedrock.converse(
                    modelId=model_id,
                    messages=[{"role": "user", "content": [{"text": prompt}]}],
                    inferenceConfig={"maxTokens": 900, "temperature": 0.2},
                )
                content_blocks = resp.get("output", {}).get("message", {}).get("content", [])
                text = "".join(
                    block.get("text", "") for block in content_blocks if isinstance(block, dict)
                )
                parsed = _parse_bedrock_json(text)
                if parsed:
                    return parsed
            except Exception:
                pass

        if hasattr(bedrock, "invoke_model") and "anthropic" in model_id.lower():
            try:
                body = json.dumps({
                    "anthropic_version": "bedrock-2023-05-31",
                    "max_tokens": 900,
                    "temperature": 0.2,
                    "messages": [{"role": "user", "content": prompt}],
                })
                resp = bedrock.invoke_model(modelId=model_id, body=body)
                resp_body = json.loads(resp["body"].read().decode("utf-8"))
                text = resp_body["content"][0]["text"]
                parsed = _parse_bedrock_json(text)
                if parsed:
                    return parsed
            except Exception:
                pass

    logger.warning("Bedrock generation failed; falling back to knowledge base templates.")
    return None


def _translate_to_hindi(text: str) -> Optional[str]:
    """Translate English explanation to Hindi via Amazon Translate."""
    if not text:
        return None
    try:
        translate = __import__("boto3").client("translate", region_name=_get_aws_region())
        resp = translate.translate_text(
            Text=text,
            SourceLanguageCode="en",
            TargetLanguageCode="hi",
        )
        return resp.get("TranslatedText")
    except Exception:
        logger.warning("Amazon Translate failed; falling back to Hindi templates.")
        return None


def _synthesize_polly_audio(text: str, language: str) -> Optional[str]:
    """
    Synthesize MP3 audio via Amazon Polly and return a base64 data URI.
    Returns None in LOCAL_MODE or if Polly synthesis fails.
    """
    if LOCAL_MODE or not text:
        return None

    polly = __import__("boto3").client("polly", region_name=_get_aws_region())
    candidates = (
        [
            {"VoiceId": "Kajal", "Engine": "neural", "LanguageCode": "hi-IN"},
            {"VoiceId": "Aditi", "Engine": "standard", "LanguageCode": "hi-IN"},
        ]
        if language == "hi"
        else [
            {"VoiceId": "Kajal", "Engine": "neural", "LanguageCode": "en-IN"},
            {"VoiceId": "Joanna", "Engine": "standard", "LanguageCode": "en-US"},
        ]
    )

    for cfg in candidates:
        try:
            resp = polly.synthesize_speech(
                Text=text[:2800],
                OutputFormat="mp3",
                VoiceId=cfg["VoiceId"],
                Engine=cfg["Engine"],
                LanguageCode=cfg["LanguageCode"],
            )
            audio_bytes = resp["AudioStream"].read()
            b64 = base64.b64encode(audio_bytes).decode("ascii")
            return f"data:audio/mpeg;base64,{b64}"
        except Exception:
            continue

    logger.warning("Amazon Polly audio synthesis failed; returning null audio_url.")
    return None


def process_verdict(payload: Dict[str, Any]) -> Dict[str, Any]:
    """
    Run all DBT readiness checks and generate verdict, fix steps, explanation, and bank letter.
    """
    aadhaar_name = " ".join(strip_aadhaar_numbers(str(payload.get("aadhaar_name") or ""), replacement="").split())
    bank_name = " ".join(strip_aadhaar_numbers(str(payload.get("bank_name") or ""), replacement="").split())
    aadhaar_dob = strip_aadhaar_numbers(str(payload.get("aadhaar_dob") or "")).strip()
    bank_dob = strip_aadhaar_numbers(str(payload.get("bank_dob") or "")).strip()
    ifsc = strip_aadhaar_numbers(str(payload.get("ifsc") or "")).strip()
    account_no_last4 = strip_aadhaar_numbers(
        str(payload.get("account_no_last4") or payload.get("account_no") or "")
    ).strip()
    self_declared = payload.get("self_declared") or {}
    language = "hi" if str(payload.get("language", "en")).lower().startswith("hi") else "en"
    skip_stats = bool(payload.get("skip_stats", False))
    is_hi = language == "hi"

    checks: List[Dict[str, Any]] = []

    # 1. Name matching check
    name_res = match_names(aadhaar_name, bank_name)
    name_status = str(name_res["status"])
    name_reason = str(name_res["reason_code"])
    name_found = (
        f"आधार: '{aadhaar_name or 'उपलब्ध नहीं'}' | पासबुक: '{bank_name or 'उपलब्ध नहीं'}' (मिलान स्कोर: {name_res['score']:.2f})"
        if is_hi
        else f"Aadhaar: '{aadhaar_name or 'N/A'}' | Passbook: '{bank_name or 'N/A'}' (score: {name_res['score']:.2f})"
    )
    checks.append({
        "id": "name_match",
        "label": "आधार और बैंक नाम मिलान" if is_hi else "Aadhaar & Bank Name Match",
        "status": name_status,
        "found": name_found,
        "reason_code": name_reason,
        "kb_code": "NAME_MISMATCH",
        "fix_steps": get_fix_steps("NAME_MISMATCH", language) if name_status != "green" else [],
        "meta": {
            "score": name_res["score"],
            "reason_code": name_res["reason_code"],
            "tokens": name_res["tokens"],
        },
    })

    # 2. IFSC check (with live RBI/Razorpay branch verification)
    ifsc_res = validate_ifsc(ifsc, live_lookup=True)
    bank_org_name = str(ifsc_res.get("bank_name", ""))
    branch_name = str(ifsc_res.get("branch", "") or "")
    city_name = str(ifsc_res.get("city", "") or "")
    state_name = str(ifsc_res.get("state", "") or "")
    address_text = str(ifsc_res.get("address", "") or "")
    branch_verified = ifsc_res.get("branch_verified")

    ifsc_details = {
        "code": str(ifsc_res.get("code") or ifsc),
        "bank_name": bank_org_name,
        "branch": branch_name,
        "city": city_name,
        "state": state_name,
        "address": address_text,
        "neft": bool(ifsc_res.get("neft", False)),
        "rtgs": bool(ifsc_res.get("rtgs", False)),
        "imps": bool(ifsc_res.get("imps", False)),
        "upi": bool(ifsc_res.get("upi", False)),
        "branch_verified": branch_verified,
    }

    if not ifsc_res["valid"]:
        checks.append({
            "id": "ifsc_check",
            "label": "IFSC कोड प्रारूप" if is_hi else "IFSC Code Format",
            "status": "red",
            "found": (
                f"{ifsc or 'दर्ज नहीं'} — अमान्य IFSC कोड (सही प्रारूप: 4 अक्षर + 0 + 6 अक्षर/अंक)"
                if is_hi
                else f"{ifsc or 'Not provided'} — {ifsc_res['reason']}"
            ),
            "reason_code": "IFSC_INVALID",
            "kb_code": "IFSC_INVALID",
            "fix_steps": get_fix_steps("IFSC_INVALID", language),
            "meta": ifsc_details,
        })
    elif branch_verified is False:
        branch_not_found_steps = (
            [
                "अपनी बैंक पासबुक या चेकबुक पर छपा 11-अक्षरों का IFSC कोड दोबारा जांचें।",
                "सुनिश्चित करें कि 5वां अक्षर 'O' नहीं बल्कि शून्य '0' है।",
                "यदि आपके बैंक या शाखा का विलय हुआ है, तो नया सक्रिय IFSC कोड बैंक से पुष्टि करें।",
            ]
            if is_hi
            else [
                "Double-check the 11-character IFSC code printed on your passbook or cheque book.",
                "Ensure the 5th character is zero '0' (not the letter 'O') and verify every trailing character.",
                "If your bank branch merged recently, confirm the new active IFSC code with your branch.",
            ]
        )
        checks.append({
            "id": "ifsc_check",
            "label": "IFSC कोड और शाखा सत्यापन" if is_hi else "IFSC Code & Branch Check",
            "status": "amber",
            "found": (
                f"{ifsc_res['code']} ({bank_org_name}) — IFSC प्रारूप सही है, पर यह शाखा लाइव RBI निर्देशिका में नहीं मिली"
                if is_hi
                else f"{ifsc_res['code']} ({bank_org_name}) — format valid, but branch not found in RBI directory"
            ),
            "reason_code": "IFSC_BRANCH_NOT_FOUND",
            "kb_code": "IFSC_INVALID",
            "fix_steps": branch_not_found_steps,
            "meta": ifsc_details,
        })
    else:
        if branch_verified is True and branch_name:
            found_ifsc = (
                f"{ifsc_res['code']} — {bank_org_name}, {branch_name} ({city_name})"
                if city_name
                else f"{ifsc_res['code']} — {bank_org_name}, {branch_name}"
            )
        else:
            found_ifsc = f"{ifsc_res['code']} ({bank_org_name})"
        checks.append({
            "id": "ifsc_check",
            "label": "IFSC कोड और शाखा सत्यापन" if is_hi else "IFSC Code & Branch Check",
            "status": "green",
            "found": found_ifsc,
            "reason_code": "IFSC_VALID",
            "kb_code": "IFSC_INVALID",
            "fix_steps": [],
            "meta": ifsc_details,
        })

    # 3. Account number check
    acc_res = validate_account_last4(account_no_last4)
    if acc_res["valid"]:
        checks.append({
            "id": "account_number",
            "label": "खाता संख्या जांच" if is_hi else "Account Number Check",
            "status": "green",
            "found": f"XXXX{acc_res['last4']}",
            "reason_code": "ACCOUNT_NUMBER_VALID",
            "kb_code": "ACCOUNT_NUMBER_INVALID",
            "fix_steps": [],
        })
    else:
        checks.append({
            "id": "account_number",
            "label": "खाता संख्या जांच" if is_hi else "Account Number Check",
            "status": "red",
            "found": (
                f"{account_no_last4 or 'दर्ज नहीं'} — अमान्य खाता संख्या (अंतिम 4 अंक या 9-18 अंक दर्ज करें)"
                if is_hi
                else f"{account_no_last4 or 'Not provided'} — {acc_res['reason']}"
            ),
            "reason_code": "ACCOUNT_NUMBER_INVALID",
            "kb_code": "ACCOUNT_NUMBER_INVALID",
            "fix_steps": get_fix_steps("ACCOUNT_NUMBER_INVALID", language),
        })

    # 4. DOB consistency check
    if aadhaar_dob and bank_dob:
        dob_res = check_dob_consistency(aadhaar_dob, bank_dob)
        if dob_res["match"]:
            checks.append({
                "id": "dob_check",
                "label": "जन्म तिथि मिलान" if is_hi else "Date of Birth Consistency",
                "status": "green",
                "found": (
                    f"आधार: {dob_res['aadhaar_normalized']} | बैंक: {dob_res['bank_normalized']}"
                    if is_hi
                    else f"Aadhaar: {dob_res['aadhaar_normalized']} | Bank: {dob_res['bank_normalized']}"
                ),
                "reason_code": "DOB_MATCH",
                "kb_code": "DOB_MISMATCH",
                "fix_steps": [],
            })
        elif dob_res["valid"]:
            checks.append({
                "id": "dob_check",
                "label": "जन्म तिथि मिलान" if is_hi else "Date of Birth Consistency",
                "status": "red",
                "found": (
                    f"आधार: {dob_res['aadhaar_normalized']} और बैंक: {dob_res['bank_normalized']} मेल नहीं खाती"
                    if is_hi
                    else f"Aadhaar: {dob_res['aadhaar_normalized']} vs Bank: {dob_res['bank_normalized']}"
                ),
                "reason_code": "DOB_MISMATCH",
                "kb_code": "DOB_MISMATCH",
                "fix_steps": get_fix_steps("DOB_MISMATCH", language),
            })
        else:
            checks.append({
                "id": "dob_check",
                "label": "जन्म तिथि मिलान" if is_hi else "Date of Birth Consistency",
                "status": "amber",
                "found": (
                    "जन्म तिथि का प्रारूप पढ़ा नहीं जा सका (DD/MM/YYYY अपेक्षित)"
                    if is_hi
                    else str(dob_res["reason"])
                ),
                "reason_code": "DOB_MISMATCH",
                "kb_code": "DOB_MISMATCH",
                "fix_steps": get_fix_steps("DOB_MISMATCH", language),
            })
    elif aadhaar_dob and _parse_dob(aadhaar_dob) is None:
        checks.append({
            "id": "dob_check",
            "label": "जन्म तिथि मिलान" if is_hi else "Date of Birth Consistency",
            "status": "amber",
            "found": (
                f"आधार जन्म तिथि '{aadhaar_dob}' सही प्रारूप (DD/MM/YYYY) में नहीं है।"
                if is_hi
                else f"Aadhaar DOB '{aadhaar_dob}' could not be parsed (expected DD/MM/YYYY)."
            ),
            "reason_code": "DOB_MISMATCH",
            "kb_code": "DOB_MISMATCH",
            "fix_steps": get_fix_steps("DOB_MISMATCH", language),
        })
    else:
        checks.append({
            "id": "dob_check",
            "label": "जन्म तिथि मिलान" if is_hi else "Date of Birth Consistency",
            "status": "green",
            "found": (
                f"आधार DOB: {aadhaar_dob or 'दर्ज नहीं'} (पासबुक पर DOB नहीं है / वैकल्पिक)"
                if is_hi
                else f"Aadhaar DOB: {aadhaar_dob or 'Not provided'} (Passbook DOB not printed/optional)"
            ),
            "reason_code": "DOB_NOT_ON_PASSBOOK",
            "kb_code": "DOB_MISMATCH",
            "fix_steps": [],
        })

    # 5-8. Self-declared checks
    own_name = _normalize_bool_or_unknown(self_declared.get("own_name", True))
    if own_name is True:
        checks.append({
            "id": "own_name",
            "label": "अपने नाम पर खाता" if is_hi else "Account in Own Name",
            "status": "green",
            "found": "पुष्टि हुई: बैंक खाता आपके अपने नाम पर है" if is_hi else "Confirmed: Account is in your own name",
            "reason_code": "ACCOUNT_OWN_NAME",
            "kb_code": "ACCOUNT_NOT_OWN_NAME",
            "fix_steps": [],
        })
    elif own_name is None:
        checks.append({
            "id": "own_name",
            "label": "अपने नाम पर खाता" if is_hi else "Account in Own Name",
            "status": "amber",
            "found": (
                "अनिश्चित: कृपया पुष्टि करें कि खाता केवल आपके अपने नाम पर है"
                if is_hi
                else "Uncertain: Please verify that the account is solely in your own name"
            ),
            "reason_code": "ACCOUNT_NOT_OWN_NAME",
            "kb_code": "ACCOUNT_NOT_OWN_NAME",
            "fix_steps": get_fix_steps("ACCOUNT_NOT_OWN_NAME", language),
        })
    else:
        checks.append({
            "id": "own_name",
            "label": "अपने नाम पर खाता" if is_hi else "Account in Own Name",
            "status": "red",
            "found": "खाता आपके अपने नाम पर नहीं है" if is_hi else "Account is NOT in your own name",
            "reason_code": "ACCOUNT_NOT_OWN_NAME",
            "kb_code": "ACCOUNT_NOT_OWN_NAME",
            "fix_steps": get_fix_steps("ACCOUNT_NOT_OWN_NAME", language),
        })

    active_12m = _normalize_bool_or_unknown(self_declared.get("active_12m", True))
    if active_12m is True:
        checks.append({
            "id": "active_12m",
            "label": "खाता सक्रिय (पिछले 12 महीने)" if is_hi else "Account Active (Last 12 Months)",
            "status": "green",
            "found": "पुष्टि हुई: खाते में पिछले 12 महीनों में लेनदेन हुआ है" if is_hi else "Confirmed: Account had recent transactions",
            "reason_code": "ACCOUNT_ACTIVE",
            "kb_code": "ACCOUNT_INACTIVE",
            "fix_steps": [],
        })
    elif active_12m is None:
        checks.append({
            "id": "active_12m",
            "label": "खाता सक्रिय (पिछले 12 महीने)" if is_hi else "Account Active (Last 12 Months)",
            "status": "amber",
            "found": (
                "अनिश्चित: छोटा लेनदेन करें या बैंक से पुष्टि करें कि खाता सक्रिय है"
                if is_hi
                else "Uncertain: Make a small transaction or verify account is active"
            ),
            "reason_code": "ACCOUNT_INACTIVE",
            "kb_code": "ACCOUNT_INACTIVE",
            "fix_steps": get_fix_steps("ACCOUNT_INACTIVE", language),
        })
    else:
        checks.append({
            "id": "active_12m",
            "label": "खाता सक्रिय (पिछले 12 महीने)" if is_hi else "Account Active (Last 12 Months)",
            "status": "red",
            "found": (
                "पिछले 12 महीनों में कोई लेनदेन नहीं — खाता निष्क्रिय (Dormant) हो सकता है"
                if is_hi
                else "No transactions in last 12 months — account may be dormant"
            ),
            "reason_code": "ACCOUNT_INACTIVE",
            "kb_code": "ACCOUNT_INACTIVE",
            "fix_steps": get_fix_steps("ACCOUNT_INACTIVE", language),
        })

    aadhaar_seeded = _normalize_bool_or_unknown(self_declared.get("aadhaar_seeded", True))
    if aadhaar_seeded is True:
        checks.append({
            "id": "aadhaar_seeded",
            "label": "आधार सीडिंग और NPCI मैपिंग" if is_hi else "Aadhaar Seeded & NPCI Mapped",
            "status": "green",
            "found": "पुष्टि हुई: खाते में आधार सीडिंग / NPCI मैपिंग सक्रिय है" if is_hi else "Confirmed: Aadhaar seeded for DBT / NPCI mapping",
            "reason_code": "AADHAAR_SEEDED",
            "kb_code": "AADHAAR_NOT_SEEDED",
            "fix_steps": [],
        })
    elif aadhaar_seeded is None:
        checks.append({
            "id": "aadhaar_seeded",
            "label": "आधार सीडिंग और NPCI मैपिंग" if is_hi else "Aadhaar Seeded & NPCI Mapped",
            "status": "amber",
            "found": (
                "अनिश्चित: *99*99*1# डायल करें या UIDAI BASE पर NPCI मैपर स्थिति जांचें"
                if is_hi
                else "Uncertain: Verify NPCI mapper status by dialing *99*99*1# or checking UIDAI BASE"
            ),
            "reason_code": "NPCI_NOT_MAPPED",
            "kb_code": "NPCI_NOT_MAPPED",
            "fix_steps": get_fix_steps("NPCI_NOT_MAPPED", language),
        })
    else:
        checks.append({
            "id": "aadhaar_seeded",
            "label": "आधार सीडिंग और NPCI मैपिंग" if is_hi else "Aadhaar Seeded & NPCI Mapped",
            "status": "red",
            "found": (
                "इस खाते में आधार सीड / NPCI मैप नहीं है"
                if is_hi
                else "Aadhaar is NOT seeded / NPCI mapped to this account"
            ),
            "reason_code": "AADHAAR_NOT_SEEDED",
            "kb_code": "AADHAAR_NOT_SEEDED",
            "fix_steps": get_fix_steps("AADHAAR_NOT_SEEDED", language),
        })

    mobile_linked = _normalize_bool_or_unknown(self_declared.get("mobile_linked", True))
    if mobile_linked is True:
        checks.append({
            "id": "mobile_linked",
            "label": "मोबाइल नंबर लिंक" if is_hi else "Mobile Number Linked",
            "status": "green",
            "found": "पुष्टि हुई: OTP और SMS अलर्ट के लिए मोबाइल नंबर लिंक है" if is_hi else "Confirmed: Mobile number linked for OTP and SMS alerts",
            "reason_code": "MOBILE_LINKED",
            "kb_code": "MOBILE_NOT_LINKED",
            "fix_steps": [],
        })
    elif mobile_linked is None:
        checks.append({
            "id": "mobile_linked",
            "label": "मोबाइल नंबर लिंक" if is_hi else "Mobile Number Linked",
            "status": "amber",
            "found": (
                "अनिश्चित: पुष्टि करें कि मोबाइल नंबर बैंक और आधार से लिंक है"
                if is_hi
                else "Uncertain: Confirm mobile number is linked with bank & Aadhaar"
            ),
            "reason_code": "MOBILE_NOT_LINKED",
            "kb_code": "MOBILE_NOT_LINKED",
            "fix_steps": get_fix_steps("MOBILE_NOT_LINKED", language),
        })
    else:
        checks.append({
            "id": "mobile_linked",
            "label": "मोबाइल नंबर लिंक" if is_hi else "Mobile Number Linked",
            "status": "amber",
            "found": (
                "मोबाइल नंबर लिंक नहीं है — OTP सत्यापन और SMS अलर्ट रुक सकते हैं"
                if is_hi
                else "Mobile number not linked — may block OTP verification and SMS alerts"
            ),
            "reason_code": "MOBILE_NOT_LINKED",
            "kb_code": "MOBILE_NOT_LINKED",
            "fix_steps": get_fix_steps("MOBILE_NOT_LINKED", language),
        })

    # 9-11. Optional Additional Scholarship Documents (Income / Caste / Domicile / Bonafide)
    extra_docs = payload.get("extra_docs") or {}
    income_name = " ".join(strip_aadhaar_numbers(str(extra_docs.get("income_name") or ""), replacement="").split())
    income_issue_date = strip_aadhaar_numbers(str(extra_docs.get("income_issue_date") or "")).strip()
    annual_income_raw = extra_docs.get("annual_income")
    annual_income_val = parse_annual_income(annual_income_raw)
    supporting_name = " ".join(strip_aadhaar_numbers(str(extra_docs.get("supporting_name") or ""), replacement="").split())
    supporting_doc_type = str(extra_docs.get("supporting_doc_type") or "caste").strip().lower()
    extra_enabled = bool(extra_docs.get("enabled"))

    income_check_statuses: List[str] = []
    supporting_check_statuses: List[str] = []

    if extra_enabled or income_name or income_issue_date:
        if income_name:
            inc_name_res = match_names(aadhaar_name, income_name)
            inc_name_status = str(inc_name_res["status"])
            income_check_statuses.append(inc_name_status)
            checks.append({
                "id": "income_name_match",
                "label": "आय प्रमाण पत्र नाम मिलान" if is_hi else "Income Certificate Name Match",
                "status": inc_name_status,
                "found": (
                    f"आधार: '{aadhaar_name or 'N/A'}' | आय प्रमाण पत्र: '{income_name}' (स्कोर: {inc_name_res['score']:.2f})"
                    if is_hi
                    else f"Aadhaar: '{aadhaar_name or 'N/A'}' | Income Cert: '{income_name}' (score: {inc_name_res['score']:.2f})"
                ),
                "reason_code": "INCOME_NAME_MATCH" if inc_name_status == "green" else "INCOME_NAME_MISMATCH",
                "kb_code": "INCOME_NAME_MISMATCH",
                "fix_steps": get_fix_steps("INCOME_NAME_MISMATCH", language) if inc_name_status != "green" else [],
            })

        inc_date_res = validate_income_certificate_date(income_issue_date)
        inc_date_status = str(inc_date_res["status"])
        income_check_statuses.append(inc_date_status)
        inc_amt_suffix = f" | ₹{annual_income_val:,}/yr" if annual_income_val is not None else ""
        if is_hi:
            inc_date_found = (
                f"जारी तिथि: {inc_date_res['normalized'] or (income_issue_date or 'दर्ज नहीं')}{inc_amt_suffix} — "
                + (
                    "वैध (12 माह के भीतर)"
                    if inc_date_status == "green"
                    else "अवधि समाप्त / 1 वर्ष से पुराना"
                    if inc_date_status == "red"
                    else "जारी तिथि की 1-वर्षीय वैधता जांचें"
                )
            )
        else:
            inc_date_found = f"{inc_date_res['reason']}{inc_amt_suffix}"
        checks.append({
            "id": "income_validity",
            "label": "आय प्रमाण पत्र वैधता (12 माह)" if is_hi else "Income Certificate Validity (12 Months)",
            "status": inc_date_status,
            "found": inc_date_found,
            "reason_code": "INCOME_CERT_VALID" if inc_date_status == "green" else "INCOME_CERT_EXPIRED",
            "kb_code": "INCOME_CERT_EXPIRED",
            "fix_steps": get_fix_steps("INCOME_CERT_EXPIRED", language) if inc_date_status != "green" else [],
        })

    if supporting_name:
        doc_label_map_en = {
            "caste": "Caste / EWS Certificate",
            "ews": "EWS Certificate",
            "domicile": "Domicile Certificate",
            "bonafide": "College Bonafide / Marksheet",
        }
        doc_label_map_hi = {
            "caste": "जाति / EWS प्रमाण पत्र",
            "ews": "EWS प्रमाण पत्र",
            "domicile": "निवास (Domicile) प्रमाण पत्र",
            "bonafide": "कॉलेज बोनाफाइड / मार्कशीट",
        }
        doc_label_en = doc_label_map_en.get(supporting_doc_type, "Caste / Domicile / Bonafide")
        doc_label_hi = doc_label_map_hi.get(supporting_doc_type, "सहायक प्रमाण पत्र")

        supp_res = match_names(aadhaar_name, supporting_name)
        supp_status = str(supp_res["status"])
        supporting_check_statuses.append(supp_status)
        checks.append({
            "id": "supporting_doc_match",
            "label": f"{doc_label_hi} नाम मिलान" if is_hi else f"{doc_label_en} Name Match",
            "status": supp_status,
            "found": (
                f"आधार: '{aadhaar_name or 'N/A'}' | {doc_label_hi}: '{supporting_name}' (स्कोर: {supp_res['score']:.2f})"
                if is_hi
                else f"Aadhaar: '{aadhaar_name or 'N/A'}' | {doc_label_en}: '{supporting_name}' (score: {supp_res['score']:.2f})"
            ),
            "reason_code": "SUPPORTING_DOC_MATCH" if supp_status == "green" else "SUPPORTING_DOC_NAME_MISMATCH",
            "kb_code": "SUPPORTING_DOC_NAME_MISMATCH",
            "fix_steps": get_fix_steps("SUPPORTING_DOC_NAME_MISMATCH", language) if supp_status != "green" else [],
        })

    statuses = [c["status"] for c in checks]
    if "red" in statuses:
        overall = "red"
    elif "amber" in statuses:
        overall = "amber"
    else:
        overall = "green"

    issues_found = sum(1 for s in statuses if s != "green")
    issue_codes = [c["kb_code"] for c in checks if c["status"] != "green"]

    # Record anonymous counters without any PII (skip when UI re-fetches on language toggle)
    if not skip_stats:
        _record_anonymous_stats(overall, issue_codes)

    # Generate explanation & bank letter (Bedrock in AWS mode with template fallback)
    explanation_gen: Optional[str] = None
    bank_letter: Optional[str] = None
    safe_last4 = str(acc_res.get("last4") or "")

    if not LOCAL_MODE:
        bedrock_res = _generate_with_bedrock(
            overall=overall,
            checks=checks,
            bank_org_name=bank_org_name,
            ifsc=ifsc_res.get("code") or ifsc,
            account_last4=safe_last4,
            aadhaar_name=aadhaar_name,
            bank_name=bank_name,
            language=language,
        )
        if bedrock_res:
            explanation_gen, bank_letter = bedrock_res
            if language == "hi" and bank_letter and not any("\u0900" <= ch <= "\u097f" for ch in bank_letter):
                bank_letter = None

    if not bank_letter:
        bank_letter = _build_template_bank_letter(
            overall=overall,
            aadhaar_name=aadhaar_name,
            bank_name=bank_name,
            ifsc=str(ifsc_res.get("code") or ifsc),
            account_last4=safe_last4,
            bank_org_name=bank_org_name,
            checks=checks,
            language=language,
            branch=branch_name,
            city=city_name,
            state=state_name,
        )

    if language == "hi":
        if not LOCAL_MODE and explanation_gen:
            # If Bedrock returned English despite prompt, Translate converts it; if already Devanagari, keep it
            if any("\u0900" <= ch <= "\u097f" for ch in explanation_gen):
                explanation_text = explanation_gen
            else:
                translated = _translate_to_hindi(explanation_gen)
                explanation_text = translated or _build_template_explanation(overall, checks, "hi")
        else:
            explanation_text = _build_template_explanation(overall, checks, "hi")
    else:
        explanation_text = explanation_gen or _build_template_explanation(overall, checks, "en")

    audio_url = _synthesize_polly_audio(explanation_text, language)

    # Strip internal kb_code helper field from API output while preserving optional meta
    public_checks = []
    for c in checks:
        item: Dict[str, Any] = {
            "id": c["id"],
            "label": c["label"],
            "status": c["status"],
            "found": c["found"],
            "reason_code": c["reason_code"],
            "fix_steps": c["fix_steps"],
        }
        if "meta" in c:
            item["meta"] = c["meta"]
        public_checks.append(item)

    logger.info("Processed /verdict (overall=%s, issues=%d).", overall, issues_found)

    def _collapse_doc_status(st_list: List[str]) -> str:
        if not st_list:
            return "unchecked"
        if "red" in st_list:
            return "red"
        if "amber" in st_list:
            return "amber"
        return "green"

    verified_docs = {
        "aadhaar_bank": overall,
        "income": _collapse_doc_status(income_check_statuses),
        "supporting": _collapse_doc_status(supporting_check_statuses),
    }

    return {
        "overall": overall,
        "checks": public_checks,
        "ifsc_details": ifsc_details,
        "verified_docs": verified_docs,
        "explanation": {
            "lang": language,
            "text": explanation_text,
            "audio_url": audio_url,
        },
        "bank_letter": bank_letter,
        "stats": {
            "total_checks": len(public_checks),
            "issues_found": issues_found,
        },
    }


def _parse_csv_rows(csv_text: str) -> List[Dict[str, Any]]:
    """Parse CSV text into normalized student row dictionaries."""
    if not csv_text or not csv_text.strip():
        return []
    reader = csv.DictReader(io.StringIO(csv_text.strip()))
    rows: List[Dict[str, Any]] = []
    for idx, raw in enumerate(reader, 1):
        norm = {str(k).strip().lower(): (v or "").strip() for k, v in raw.items() if k is not None}
        rows.append({
            "student_id": norm.get("student_id") or norm.get("id") or norm.get("roll_no") or f"ROW-{idx}",
            "aadhaar_name": norm.get("aadhaar_name") or norm.get("aadhar_name") or norm.get("name") or "",
            "bank_name": norm.get("bank_name") or norm.get("account_holder_name") or norm.get("passbook_name") or "",
            "ifsc": norm.get("ifsc") or norm.get("ifsc_code") or "",
            "account_no_last4": norm.get("account_no_last4") or norm.get("account_no") or norm.get("account_last4") or "",
            "aadhaar_dob": norm.get("aadhaar_dob") or "",
            "bank_dob": norm.get("bank_dob") or "",
        })
    return rows


def process_batch_check(payload: Dict[str, Any]) -> Dict[str, Any]:
    """
    Run batch DBT pre-checks for college scholarship offices.

    Accepts either `rows` (list of dicts) or `csv_text` (CSV string).
    """
    rows = payload.get("rows")
    if not rows and payload.get("csv_text"):
        rows = _parse_csv_rows(str(payload["csv_text"]))
    if not isinstance(rows, list):
        rows = []

    results: List[Dict[str, Any]] = []
    summary = {"total": 0, "green": 0, "amber": 0, "red": 0}

    for idx, row in enumerate(rows, 1):
        if not isinstance(row, dict):
            continue
        student_id = strip_aadhaar_numbers(str(row.get("student_id") or f"ROW-{idx}")).strip()
        aadhaar_name = " ".join(strip_aadhaar_numbers(str(row.get("aadhaar_name") or ""), replacement="").split())
        bank_name = " ".join(strip_aadhaar_numbers(str(row.get("bank_name") or ""), replacement="").split())
        ifsc = strip_aadhaar_numbers(str(row.get("ifsc") or "")).strip()
        acc = strip_aadhaar_numbers(str(row.get("account_no_last4") or row.get("account_no") or "")).strip()
        aadhaar_dob = strip_aadhaar_numbers(str(row.get("aadhaar_dob") or "")).strip()
        bank_dob = strip_aadhaar_numbers(str(row.get("bank_dob") or "")).strip()

        issues: List[str] = []
        reason_codes: List[str] = []
        row_statuses: List[str] = []

        name_res = match_names(aadhaar_name, bank_name)
        row_statuses.append(str(name_res["status"]))
        if name_res["status"] != "green":
            reason_codes.append("NAME_MISMATCH")
            issues.append(str(name_res["details"]))

        ifsc_res = validate_ifsc(ifsc, live_lookup=False)
        if not ifsc_res["valid"]:
            row_statuses.append("red")
            reason_codes.append("IFSC_INVALID")
            issues.append(str(ifsc_res["reason"]))
        else:
            row_statuses.append("green")

        if acc:
            acc_res = validate_account_last4(acc)
            if not acc_res["valid"]:
                row_statuses.append("red")
                reason_codes.append("ACCOUNT_NUMBER_INVALID")
                issues.append(str(acc_res["reason"]))
            else:
                row_statuses.append("green")

        if aadhaar_dob and bank_dob:
            dob_res = check_dob_consistency(aadhaar_dob, bank_dob)
            if not dob_res["match"]:
                row_statuses.append("red" if dob_res["valid"] else "amber")
                reason_codes.append("DOB_MISMATCH")
                issues.append(str(dob_res["reason"]))
            else:
                row_statuses.append("green")

        if "red" in row_statuses:
            status = "red"
        elif "amber" in row_statuses:
            status = "amber"
        else:
            status = "green"

        summary["total"] += 1
        summary[status] += 1

        results.append({
            "student_id": student_id,
            "aadhaar_name": aadhaar_name,
            "bank_name": bank_name,
            "ifsc": ifsc_res.get("code") or ifsc,
            "bank_org": ifsc_res.get("bank_name", ""),
            "status": status,
            "name_score": name_res["score"],
            "reason_codes": reason_codes,
            "issues": issues,
        })

    logger.info("Processed /batch-check (rows=%d).", summary["total"])
    return {"summary": summary, "results": results}


def _is_apigw_event(event: Dict[str, Any]) -> bool:
    """Return True if event originates from AWS API Gateway (v1 or HTTP API v2)."""
    return isinstance(event, dict) and (
        "requestContext" in event
        or "rawPath" in event
        or ("body" in event and isinstance(event.get("body"), str))
    )


def _extract_route(event: Dict[str, Any]) -> Tuple[str, str]:
    """Extract (HTTP method, path) from API Gateway v1/v2 event."""
    method = (
        event.get("requestContext", {}).get("http", {}).get("method")
        or event.get("httpMethod")
        or "POST"
    ).upper()
    path = (
        event.get("rawPath")
        or event.get("path")
        or event.get("requestContext", {}).get("http", {}).get("path")
        or "/api/verdict"
    ).lower()
    return method, path


def _parse_apigw_body(event: Dict[str, Any]) -> Dict[str, Any]:
    """Decode JSON body from API Gateway event."""
    raw_body = event.get("body") or "{}"
    if event.get("isBase64Encoded"):
        raw_body = base64.b64decode(raw_body).decode("utf-8")
    return json.loads(raw_body) if raw_body else {}


def lookup_ifsc_endpoint(code: str) -> Dict[str, Any]:
    """Handle GET /api/ifsc/{code} requests using live RBI lookup with fallback."""
    sanitized = strip_aadhaar_numbers(code or "").strip()
    return validate_ifsc(sanitized, live_lookup=True)


def lambda_handler(event: Dict[str, Any], context: Any) -> Dict[str, Any]:
    """
    AWS Lambda entrypoint for /api/verdict, /api/stats, /api/batch-check,
    /api/ifsc/{code}, and /api/health.
    """
    is_apigw = _is_apigw_event(event)

    if not is_apigw:
        return process_verdict(event or {})

    method, path = _extract_route(event)
    if method == "OPTIONS":
        return {"statusCode": 200, "headers": CORS_HEADERS, "body": ""}

    try:
        if path.endswith("/health"):
            return {
                "statusCode": 200,
                "headers": CORS_HEADERS,
                "body": json.dumps({"status": "ok", "local_mode": LOCAL_MODE}),
            }

        if path.endswith("/stats"):
            return {
                "statusCode": 200,
                "headers": CORS_HEADERS,
                "body": json.dumps(get_anonymous_stats()),
            }

        if method == "GET" and path.endswith("/scholarships"):
            qsp = event.get("queryStringParameters") or {}
            return {
                "statusCode": 200,
                "headers": CORS_HEADERS,
                "body": json.dumps(search_scholarships(qsp)),
            }

        if method == "GET" and "/ifsc/" in path:
            path_params = event.get("pathParameters") or {}
            raw_code = path_params.get("code")
            if not raw_code:
                raw_path = (
                    event.get("rawPath")
                    or event.get("path")
                    or event.get("requestContext", {}).get("http", {}).get("path")
                    or ""
                )
                raw_code = raw_path.split("/ifsc/", 1)[1].split("/", 1)[0] if "/ifsc/" in raw_path else ""
            code = urllib.parse.unquote(str(raw_code or ""))
            return {
                "statusCode": 200,
                "headers": CORS_HEADERS,
                "body": json.dumps(lookup_ifsc_endpoint(code)),
            }

        payload = _parse_apigw_body(event)

        if path.endswith("/batch-check"):
            result = process_batch_check(payload)
        elif path.endswith("/scholarships"):
            result = search_scholarships(payload)
        else:
            result = process_verdict(payload)

        return {
            "statusCode": 200,
            "headers": CORS_HEADERS,
            "body": json.dumps(result),
        }
    except json.JSONDecodeError:
        logger.warning("Invalid JSON payload received on verdict lambda.")
        return {
            "statusCode": 400,
            "headers": CORS_HEADERS,
            "body": json.dumps({"error": "Invalid JSON request body"}),
        }
    except Exception:
        logger.exception("Error processing request in verdict lambda.")
        return {
            "statusCode": 500,
            "headers": CORS_HEADERS,
            "body": json.dumps({"error": "Internal server error"}),
        }
