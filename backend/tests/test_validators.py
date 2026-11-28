"""
Unit tests for IFSC, bank account number, and DOB consistency validators,
plus knowledge base verification.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from matching.knowledge_base import REJECTION_REASONS, get_fix_steps
from matching import validators as val_mod
from matching.validators import (
    check_dob_consistency,
    lookup_ifsc_live,
    validate_account_last4,
    validate_account_number,
    validate_ifsc,
)


class TestIFSCValidator:
    """Tests for IFSC code validation."""

    def test_valid_ifsc_sbi(self):
        res = validate_ifsc("SBIN0001234")
        assert res["valid"] is True
        assert res["bank_name"] == "State Bank of India"

    def test_valid_ifsc_lowercase_with_spaces(self):
        res = validate_ifsc(" hdfc0002345 ")
        assert res["valid"] is True
        assert res["code"] == "HDFC0002345"
        assert res["bank_name"] == "HDFC Bank"

    def test_invalid_ifsc_fifth_char_not_zero(self):
        res = validate_ifsc("SBIN1001234")
        assert res["valid"] is False
        assert "0" in res["reason"]

    def test_invalid_ifsc_short(self):
        res = validate_ifsc("SBIN0012")
        assert res["valid"] is False

    def test_invalid_ifsc_empty(self):
        res = validate_ifsc("")
        assert res["valid"] is False

    def test_invalid_ifsc_digits_in_bank_prefix(self):
        res = validate_ifsc("SB1N0001234")
        assert res["valid"] is False

    def test_ifsc_offline_mode_skips_network(self, monkeypatch):
        def boom(*args, **kwargs):
            raise AssertionError("Network should not be called when live_lookup=False")

        monkeypatch.setattr(val_mod.urllib.request, "urlopen", boom)
        res = validate_ifsc("SBIN0001109", live_lookup=False)
        assert res["valid"] is True
        assert res["bank_name"] == "State Bank of India"
        assert "branch_verified" not in res

    def test_ifsc_live_lookup_200_ok_and_cache(self, monkeypatch):
        import io
        import json

        calls = {"count": 0}
        payload = {
            "BANK": "State Bank of India",
            "BRANCH": "IIT POWAI",
            "CITY": "GREATER BOMBAY",
            "STATE": "MAHARASHTRA",
            "ADDRESS": "IIT POWAI, MUMBAI",
            "NEFT": True,
            "RTGS": True,
            "IMPS": True,
            "UPI": True,
        }

        class FakeResp:
            status = 200

            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

            def read(self):
                return json.dumps(payload).encode("utf-8")

        def fake_urlopen(req, timeout=2.5):
            calls["count"] += 1
            return FakeResp()

        monkeypatch.setattr(val_mod, "_IFSC_CACHE", {})
        monkeypatch.setattr(val_mod.urllib.request, "urlopen", fake_urlopen)

        res1 = validate_ifsc("SBIN0001109", live_lookup=True)
        res2 = lookup_ifsc_live("SBIN0001109")
        assert res1["valid"] is True
        assert res1["branch_verified"] is True
        assert res1["branch"] == "IIT POWAI"
        assert res1["city"] == "GREATER BOMBAY"
        assert res1["upi"] is True
        assert res2 is not None and res2["found"] is True
        assert calls["count"] == 1  # served second call from cache

    def test_ifsc_live_lookup_404_not_found(self, monkeypatch):
        import urllib.error

        def fake_404(req, timeout=2.5):
            raise urllib.error.HTTPError(req.full_url, 404, "Not Found", {}, None)

        monkeypatch.setattr(val_mod, "_IFSC_CACHE", {})
        monkeypatch.setattr(val_mod.urllib.request, "urlopen", fake_404)

        res = validate_ifsc("SBIN0999999", live_lookup=True)
        assert res["valid"] is True
        assert res["branch_verified"] is False
        assert res["branch"] == ""

    def test_ifsc_live_lookup_timeout_falls_back_gracefully(self, monkeypatch):
        import urllib.error

        def fake_timeout(req, timeout=2.5):
            raise urllib.error.URLError("timed out")

        monkeypatch.setattr(val_mod, "_IFSC_CACHE", {})
        monkeypatch.setattr(val_mod.urllib.request, "urlopen", fake_timeout)

        res = validate_ifsc("IDFB0010203", live_lookup=True)
        assert res["valid"] is True
        assert res["branch_verified"] is None
        assert res["bank_name"] == "IDFC First Bank"


class TestAccountNumberValidator:
    """Tests for full and masked bank account number validation."""

    def test_valid_account_9_digits(self):
        res = validate_account_number("123456789")
        assert res["valid"] is True

    def test_valid_account_11_digits(self):
        res = validate_account_number("20345678901")
        assert res["valid"] is True

    def test_valid_account_18_digits(self):
        res = validate_account_number("123456789012345678")
        assert res["valid"] is True

    def test_invalid_account_too_short(self):
        res = validate_account_number("12345678")
        assert res["valid"] is False

    def test_invalid_account_too_long(self):
        res = validate_account_number("1234567890123456789")
        assert res["valid"] is False

    def test_invalid_account_with_letters(self):
        res = validate_account_number("12345ABC901")
        assert res["valid"] is False

    def test_valid_account_last4_and_masked(self):
        res1 = validate_account_last4("4521")
        res2 = validate_account_last4("XXXX4521")
        res3 = validate_account_last4("12345678901")
        assert res1["valid"] is True and res1["last4"] == "4521"
        assert res2["valid"] is True and res2["last4"] == "4521"
        assert res3["valid"] is True and res3["last4"] == "8901"


class TestDOBConsistency:
    """Tests for multi-format DOB comparison."""

    def test_dob_match_different_formats(self):
        res = check_dob_consistency("15/08/2002", "2002-08-15")
        assert res["valid"] is True
        assert res["match"] is True

    def test_dob_match_dash_and_slash(self):
        res = check_dob_consistency("05-02-2001", "05/02/2001")
        assert res["valid"] is True
        assert res["match"] is True

    def test_dob_mismatch(self):
        res = check_dob_consistency("15/08/2002", "16/08/2002")
        assert res["valid"] is True
        assert res["match"] is False

    def test_dob_unparseable(self):
        res = check_dob_consistency("invalid-date", "15/08/2002")
        assert res["valid"] is False
        assert res["match"] is False


class TestKnowledgeBase:
    """Verify all 10 rejection codes exist with EN & HI content."""

    def test_all_10_rejection_reasons_present(self):
        expected = {
            "NAME_MISMATCH",
            "IFSC_INVALID",
            "ACCOUNT_INACTIVE",
            "AADHAAR_NOT_SEEDED",
            "NPCI_NOT_MAPPED",
            "ACCOUNT_NOT_OWN_NAME",
            "MOBILE_NOT_LINKED",
            "DOB_MISMATCH",
            "ACCOUNT_NUMBER_INVALID",
            "BANK_BRANCH_MISMATCH",
        }
        assert expected.issubset(set(REJECTION_REASONS.keys()))
        for code in expected:
            assert len(get_fix_steps(code, "en")) >= 1
            assert len(get_fix_steps(code, "hi")) >= 1
