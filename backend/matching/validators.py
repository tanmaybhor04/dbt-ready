"""
Field validators for bank IFSC codes, account numbers, and dates of birth.
"""

import json
import re
import urllib.error
import urllib.request
from datetime import datetime
from typing import Any, Dict, Optional

# In-memory cache for live RBI/Razorpay IFSC lookups
_IFSC_CACHE: Dict[str, Dict[str, Any]] = {}

# Common Indian bank IFSC 4-letter prefixes mapped to bank names
IFSC_BANK_CODES: Dict[str, str] = {
    "SBIN": "State Bank of India",
    "HDFC": "HDFC Bank",
    "ICIC": "ICICI Bank",
    "AXIS": "Axis Bank",
    "PUNB": "Punjab National Bank",
    "BARB": "Bank of Baroda",
    "CNRB": "Canara Bank",
    "UBIN": "Union Bank of India",
    "BKID": "Bank of India",
    "CBIN": "Central Bank of India",
    "IDIB": "Indian Bank",
    "IOBA": "Indian Overseas Bank",
    "UCBA": "UCO Bank",
    "MAHB": "Bank of Maharashtra",
    "PSIB": "Punjab & Sind Bank",
    "KKBK": "Kotak Mahindra Bank",
    "INDB": "IndusInd Bank",
    "YESB": "Yes Bank",
    "FDRL": "Federal Bank",
    "IDFB": "IDFC First Bank",
    "UTIB": "Axis Bank",
    "IBKL": "IDBI Bank",
    "KARB": "Karnataka Bank",
    "KVBL": "Karur Vysya Bank",
    "TMBL": "Tamilnad Mercantile Bank",
    "SIBL": "South Indian Bank",
    "CSBK": "CSB Bank",
    "DCBL": "DCB Bank",
    "RATN": "RBL Bank",
    "JAKA": "Jammu & Kashmir Bank",
    "BDBL": "Bandhan Bank",
    "AUBL": "AU Small Finance Bank",
    "ESFB": "Equitas Small Finance Bank",
    "UJVN": "Ujjivan Small Finance Bank",
    "PYTM": "Paytm Payments Bank",
    "AIRP": "Airtel Payments Bank",
    "IPOS": "India Post Payments Bank",
    "CITI": "Citibank",
    "HSBC": "HSBC Bank",
    "SCBL": "Standard Chartered Bank",
    "DBSS": "DBS Bank",
    "KLGB": "Kerala Gramin Bank",
    "APGB": "Andhra Pradesh Grameena Vikas Bank",
    "BGVB": "Bangiya Gramin Vikash Bank",
    "MAHG": "Maharashtra Gramin Bank",
    "BRKG": "Baroda Rajasthan Kshetriya Gramin Bank",
    "PKGB": "Prathama UP Gramin Bank",
}

IFSC_PATTERN = re.compile(r"^[A-Z]{4}0[A-Z0-9]{6}$")

DOB_FORMATS = [
    "%d/%m/%Y",
    "%d-%m-%Y",
    "%Y-%m-%d",
    "%d.%m.%Y",
    "%Y/%m/%d",
    "%d %b %Y",
    "%d %B %Y",
    "%d/%m/%y",
    "%d-%m-%y",
]


def lookup_ifsc_live(code: str, timeout: float = 2.5) -> Optional[Dict[str, Any]]:
    """
    Query the public Razorpay/RBI IFSC directory for branch metadata.

    Results (both 200 OK and 404 Not Found) are cached in `_IFSC_CACHE`.
    Transient network/timeout errors return `None` without caching.

    Args:
        code: 11-character IFSC code.
        timeout: HTTP timeout in seconds (default 2.5).

    Returns:
        Dict with branch metadata (`found: True, ...`), `{"found": False}` on HTTP 404,
        or `None` on network timeout/error.
    """
    cleaned = (code or "").strip().upper().replace(" ", "")
    if not IFSC_PATTERN.match(cleaned):
        return None

    if cleaned in _IFSC_CACHE:
        return dict(_IFSC_CACHE[cleaned])

    url = f"https://ifsc.razorpay.com/{cleaned}"
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "DBT-Ready/1.0", "Accept": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status != 200:
                return None
            raw = json.loads(resp.read().decode("utf-8"))
            result: Dict[str, Any] = {
                "found": True,
                "bank": str(raw.get("BANK") or ""),
                "branch": str(raw.get("BRANCH") or ""),
                "city": str(raw.get("CITY") or ""),
                "state": str(raw.get("STATE") or ""),
                "address": str(raw.get("ADDRESS") or ""),
                "neft": bool(raw.get("NEFT", False)),
                "rtgs": bool(raw.get("RTGS", False)),
                "imps": bool(raw.get("IMPS", False)),
                "upi": bool(raw.get("UPI", False)),
            }
            _IFSC_CACHE[cleaned] = result
            return dict(result)
    except urllib.error.HTTPError as exc:
        if exc.code == 404:
            not_found: Dict[str, Any] = {"found": False}
            _IFSC_CACHE[cleaned] = not_found
            return dict(not_found)
        return None
    except (urllib.error.URLError, TimeoutError, OSError, ValueError):
        return None


def validate_ifsc(code: str, live_lookup: bool = True) -> Dict[str, object]:
    """
    Validate an Indian Financial System Code (IFSC) and optionally verify
    branch details via the live RBI/Razorpay IFSC directory.

    Format: 4 uppercase letters (bank code) + '0' + 6 alphanumeric characters.

    Args:
        code: IFSC code string.
        live_lookup: Whether to query `lookup_ifsc_live` when format is valid.

    Returns:
        Dict with keys:
            - valid: bool
            - code: normalized uppercase IFSC string
            - bank_name: derived or live-verified bank name, else ''
            - reason: explanation string
            - (when live_lookup=True and valid): branch_verified, and branch/city/state/etc.
    """
    if not code or not isinstance(code, str):
        return {
            "valid": False,
            "code": "",
            "bank_name": "",
            "reason": "IFSC code is empty.",
        }

    cleaned = code.strip().upper().replace(" ", "")

    if len(cleaned) != 11:
        return {
            "valid": False,
            "code": cleaned,
            "bank_name": "",
            "reason": f"IFSC code must be 11 characters long (got {len(cleaned)}).",
        }

    if not cleaned[:4].isalpha():
        return {
            "valid": False,
            "code": cleaned,
            "bank_name": "",
            "reason": "First 4 characters of IFSC must be letters (bank code).",
        }

    if cleaned[4] != "0":
        return {
            "valid": False,
            "code": cleaned,
            "bank_name": "",
            "reason": "5th character of IFSC must be '0'.",
        }

    if not IFSC_PATTERN.match(cleaned):
        return {
            "valid": False,
            "code": cleaned,
            "bank_name": "",
            "reason": "Last 6 characters of IFSC must be alphanumeric.",
        }

    bank_prefix = cleaned[:4]
    bank_name = IFSC_BANK_CODES.get(bank_prefix, f"Bank ({bank_prefix})")

    base_result: Dict[str, object] = {
        "valid": True,
        "code": cleaned,
        "bank_name": bank_name,
        "reason": f"Valid IFSC code for {bank_name}.",
    }

    if not live_lookup:
        return base_result

    live = lookup_ifsc_live(cleaned)
    if live and live.get("found") is True:
        live_bank = str(live.get("bank") or bank_name)
        branch = str(live.get("branch") or "")
        city = str(live.get("city") or "")
        base_result.update({
            "bank_name": live_bank,
            "branch": branch,
            "city": city,
            "state": str(live.get("state") or ""),
            "address": str(live.get("address") or ""),
            "neft": bool(live.get("neft", False)),
            "rtgs": bool(live.get("rtgs", False)),
            "imps": bool(live.get("imps", False)),
            "upi": bool(live.get("upi", False)),
            "branch_verified": True,
            "reason": (
                f"Verified IFSC for {live_bank}, {branch} ({city})."
                if branch
                else f"Verified IFSC for {live_bank}."
            ),
        })
    elif live and live.get("found") is False:
        base_result.update({
            "branch": "",
            "city": "",
            "state": "",
            "address": "",
            "neft": False,
            "rtgs": False,
            "imps": False,
            "upi": False,
            "branch_verified": False,
            "reason": f"Valid IFSC format ({bank_name}), but branch was not found in the live RBI directory.",
        })
    else:
        base_result["branch_verified"] = None

    return base_result


def validate_account_number(num: str) -> Dict[str, object]:
    """
    Validate an Indian bank account number.

    Standard Indian bank account numbers contain 9 to 18 digits only.

    Args:
        num: Account number string.

    Returns:
        Dict with keys:
            - valid: bool
            - reason: explanation string
    """
    if not num or not isinstance(num, str):
        return {
            "valid": False,
            "reason": "Account number is empty.",
        }

    cleaned = num.strip().replace(" ", "").replace("-", "")

    if not cleaned.isdigit():
        return {
            "valid": False,
            "reason": "Account number must contain only digits.",
        }

    if len(cleaned) < 9:
        return {
            "valid": False,
            "reason": f"Account number is too short ({len(cleaned)} digits; expected 9-18).",
        }

    if len(cleaned) > 18:
        return {
            "valid": False,
            "reason": f"Account number is too long ({len(cleaned)} digits; expected 9-18).",
        }

    if len(set(cleaned)) == 1:
        return {
            "valid": False,
            "reason": "Account number cannot consist of a single repeated digit.",
        }

    return {
        "valid": True,
        "reason": f"Valid account number ({len(cleaned)} digits).",
    }


def validate_account_last4(val: str) -> Dict[str, object]:
    """
    Validate a masked/last-4 account number (or full 9-18 digit account number).

    Used when only the last 4 digits are collected for privacy.

    Args:
        val: Last 4 digits (e.g. '1234', 'XXXX1234', '****1234') or full account number.

    Returns:
        Dict with keys: valid (bool), last4 (str), reason (str).
    """
    if not val or not isinstance(val, str):
        return {
            "valid": False,
            "last4": "",
            "reason": "Account number is empty.",
        }

    cleaned = val.strip().replace(" ", "").replace("-", "")
    # Strip common masking prefixes like XXXX or ****
    unmasked = re.sub(r"^[xX*]+", "", cleaned)

    if not unmasked.isdigit():
        return {
            "valid": False,
            "last4": "",
            "reason": "Account number must contain only digits (after optional masking).",
        }

    if len(unmasked) == 4:
        return {
            "valid": True,
            "last4": unmasked,
            "reason": f"Valid account last 4 digits (****{unmasked}).",
        }

    if 9 <= len(unmasked) <= 18:
        full_check = validate_account_number(unmasked)
        return {
            "valid": bool(full_check["valid"]),
            "last4": unmasked[-4:],
            "reason": str(full_check["reason"]),
        }

    return {
        "valid": False,
        "last4": "",
        "reason": (
            f"Expected 4 trailing digits or a 9-18 digit account number "
            f"(got {len(unmasked)} digits)."
        ),
    }


def _parse_dob(dob_str: str) -> Optional[datetime]:
    """Parse a date of birth string using common Indian date formats."""
    if not dob_str or not isinstance(dob_str, str):
        return None
    cleaned = dob_str.strip()
    if not cleaned:
        return None
    for fmt in DOB_FORMATS:
        try:
            return datetime.strptime(cleaned, fmt)
        except ValueError:
            continue
    return None


def check_dob_consistency(aadhaar_dob: str, bank_dob: str) -> Dict[str, object]:
    """
    Compare dates of birth from Aadhaar and bank records across multiple formats.

    Supported formats: DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD, DD.MM.YYYY,
    YYYY/MM/DD, DD MMM YYYY, DD MMMM YYYY.

    Args:
        aadhaar_dob: Date of birth from Aadhaar.
        bank_dob: Date of birth from bank records.

    Returns:
        Dict with keys:
            - match: bool
            - valid: bool (True if both dates parsed successfully)
            - aadhaar_normalized: ISO YYYY-MM-DD string or ''
            - bank_normalized: ISO YYYY-MM-DD string or ''
            - reason: explanation string
    """
    dt_aadhaar = _parse_dob(aadhaar_dob)
    dt_bank = _parse_dob(bank_dob)

    if dt_aadhaar is None or dt_bank is None:
        missing = []
        if dt_aadhaar is None:
            missing.append("Aadhaar DOB")
        if dt_bank is None:
            missing.append("Bank DOB")
        return {
            "match": False,
            "valid": False,
            "aadhaar_normalized": dt_aadhaar.strftime("%Y-%m-%d") if dt_aadhaar else "",
            "bank_normalized": dt_bank.strftime("%Y-%m-%d") if dt_bank else "",
            "reason": f"Could not parse date of birth for: {', '.join(missing)}.",
        }

    a_iso = dt_aadhaar.strftime("%Y-%m-%d")
    b_iso = dt_bank.strftime("%Y-%m-%d")

    if dt_aadhaar.date() == dt_bank.date():
        return {
            "match": True,
            "valid": True,
            "aadhaar_normalized": a_iso,
            "bank_normalized": b_iso,
            "reason": f"Dates of birth match ({a_iso}).",
        }

    return {
        "match": False,
        "valid": True,
        "aadhaar_normalized": a_iso,
        "bank_normalized": b_iso,
        "reason": f"Date of birth mismatch: Aadhaar ({a_iso}) vs Bank ({b_iso}).",
    }


def validate_income_certificate_date(
    issue_date_str: str,
    reference_date: Optional[datetime] = None,
    max_age_days: int = 365,
) -> Dict[str, object]:
    """
    Validate an Income Certificate issue date against typical 1-year scholarship validity.

    Returns:
        Dict with keys:
            - valid: bool (True if date parsed and is not in the future)
            - status: 'green' | 'amber' | 'red'
            - expired: bool
            - age_days: Optional[int]
            - normalized: ISO YYYY-MM-DD string or ''
            - reason: explanation string
    """
    if not issue_date_str or not isinstance(issue_date_str, str) or not issue_date_str.strip():
        return {
            "valid": False,
            "status": "amber",
            "expired": False,
            "age_days": None,
            "normalized": "",
            "reason": "Income certificate issue date not provided — verify 12-month validity manually.",
        }

    dt_issue = _parse_dob(issue_date_str)
    if dt_issue is None:
        return {
            "valid": False,
            "status": "amber",
            "expired": False,
            "age_days": None,
            "normalized": "",
            "reason": f"Could not parse issue date '{issue_date_str.strip()}' (expected DD/MM/YYYY).",
        }

    ref = (reference_date or datetime.now()).date()
    issue_day = dt_issue.date()
    iso = issue_day.strftime("%Y-%m-%d")
    age_days = (ref - issue_day).days

    if age_days < -1:
        return {
            "valid": False,
            "status": "red",
            "expired": False,
            "age_days": age_days,
            "normalized": iso,
            "reason": f"Issue date ({iso}) is in the future — check for an OCR typo.",
        }

    if age_days > max_age_days:
        return {
            "valid": True,
            "status": "red",
            "expired": True,
            "age_days": age_days,
            "normalized": iso,
            "reason": (
                f"Issued on {iso} ({age_days} days ago) — older than 12 months. "
                "Most scholarship portals require renewal within 1 year."
            ),
        }

    if age_days >= 330:
        return {
            "valid": True,
            "status": "amber",
            "expired": False,
            "age_days": age_days,
            "normalized": iso,
            "reason": (
                f"Issued on {iso} ({age_days} days ago) — nearing 1-year expiry. "
                "Confirm financial-year validity before portal deadline."
            ),
        }

    return {
        "valid": True,
        "status": "green",
        "expired": False,
        "age_days": age_days,
        "normalized": iso,
        "reason": f"Issued on {iso} ({max(0, age_days)} days ago) — within 12-month validity.",
    }


def parse_annual_income(val: Any) -> Optional[int]:
    """Parse annual family income string/int into integer INR, or None."""
    if val is None or isinstance(val, bool):
        return None
    if isinstance(val, (int, float)):
        return int(val) if val >= 0 else None
    digits = re.sub(r"[^\d]", "", str(val))
    if not digits:
        return None
    try:
        amount = int(digits)
        return amount if amount >= 0 else None
    except ValueError:
        return None
