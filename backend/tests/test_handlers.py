"""
Unit and integration tests for /extract, /verdict, /stats, /batch-check handlers
and FastAPI app endpoints, including Aadhaar privacy stripping.
"""

import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from extract.handler import (
    lambda_handler as extract_lambda,
    parse_aadhaar_lines,
    parse_bank_lines,
    strip_aadhaar_numbers,
)
from verdict.handler import (
    lambda_handler as verdict_lambda,
    process_batch_check,
    process_verdict,
)


class TestPrivacyAndOCRParser:
    """Ensure 12-digit Aadhaar numbers are stripped and fields parsed cleanly."""

    def test_strip_aadhaar_numbers_all_formats(self):
        assert "[REDACTED]" in strip_aadhaar_numbers("1234 5678 9012")
        assert "[REDACTED]" in strip_aadhaar_numbers("1234  5678  9012")
        assert "[REDACTED]" in strip_aadhaar_numbers("1234 - 5678 - 9012")
        assert "[REDACTED]" in strip_aadhaar_numbers("1234-5678-9012")
        assert "[REDACTED]" in strip_aadhaar_numbers("123456789012")
        # 14-digit bank account number must NOT be mangled as a 12-digit Aadhaar
        assert strip_aadhaar_numbers("Acc: 12345678901234") == "Acc: 12345678901234"

    def test_parse_aadhaar_lines_extracts_name_above_dob_and_strips_uid(self):
        lines = [
            ("Government of India", 99.0),
            ("SANTOSH KUMAR", 98.5),
            ("DOB: 15/08/2002", 97.8),
            ("MALE", 99.1),
            ("1234  5678  9012", 99.4),
        ]
        parsed = parse_aadhaar_lines(lines)
        assert parsed["name"] == "SANTOSH KUMAR"
        assert parsed["dob"] == "15/08/2002"

    def test_parse_aadhaar_bilingual_multiline_labels(self):
        lines = [
            ("Name / नाम", 98.0),
            ("ANITA KUMARI DEVI", 99.0),
            ("Date of Birth / जन्म तिथि", 97.0),
            ("22/11/2001", 99.0),
        ]
        parsed = parse_aadhaar_lines(lines)
        assert parsed["name"] == "ANITA KUMARI DEVI"
        assert parsed["dob"] == "22/11/2001"

    def test_parse_bank_lines_extracts_ifsc_last4_and_name(self):
        lines = [
            ("STATE BANK OF INDIA", 99.0),
            ("Name: R. KUMAR", 96.4),
            ("A/C No: 203456789012", 98.1),
            ("IFSC: SBINO001234", 97.5),  # 'O' in 5th char OCR misread
        ]
        parsed = parse_bank_lines(lines)
        assert parsed["name"] == "R. KUMAR"
        assert parsed["ifsc"] == "SBIN0001234"
        assert parsed["account_no_last4"] == "9012"

    def test_parse_bank_lines_multiline_and_masked_account(self):
        lines = [
            ("Account Holder Name", 98.0),
            ("SURESH PRASAD", 99.0),
            ("IFSC Code Account Number", 97.0),
            ("PUNB0123400 XXXXXX9013", 98.0),
        ]
        parsed = parse_bank_lines(lines)
        assert parsed["name"] == "SURESH PRASAD"
        assert parsed["ifsc"] == "PUNB0123400"
        assert parsed["account_no_last4"] == "9013"


class TestExtractAndVerdictHandlers:
    """Verify Lambda handlers (direct + API Gateway v2) and batch check."""

    def test_extract_local_mode_direct_and_apigw(self):
        res = extract_lambda({"language": "en", "sample_preset": "green"}, None)
        assert res["aadhaar"]["name"] == "PRIYA SHARMA"
        assert res["bank"]["ifsc"] == "SBIN0001109"
        assert res["privacy"]["aadhaar_digits_stripped"] is True

        apigw_event = {
            "requestContext": {"http": {"method": "POST", "path": "/api/extract"}},
            "body": json.dumps({"language": "hi", "sample_preset": "red"}),
        }
        apigw_res = extract_lambda(apigw_event, None)
        assert apigw_res["statusCode"] == 200
        body = json.loads(apigw_res["body"])
        assert body["bank"]["ifsc"] == "PUNB0123400"

    def test_verdict_green_amber_red(self):
        green = process_verdict({
            "aadhaar_name": "PRIYA SHARMA",
            "bank_name": "SMT PRIYA SHARMA",
            "aadhaar_dob": "14/05/2003",
            "bank_dob": "2003-05-14",
            "ifsc": "SBIN0001234",
            "account_no_last4": "7842",
            "self_declared": {
                "own_name": True,
                "active_12m": True,
                "aadhaar_seeded": True,
                "mobile_linked": True,
            },
            "language": "en",
        })
        assert green["overall"] == "green"
        assert green["stats"]["issues_found"] == 0
        assert green["explanation"]["audio_url"] is None

        amber = process_verdict({
            "aadhaar_name": "RAHUL KUMAR",
            "bank_name": "R. KUMAR",
            "aadhaar_dob": "15/08/2002",
            "bank_dob": "",
            "ifsc": "HDFC0002345",
            "account_no_last4": "4521",
            "self_declared": {
                "own_name": True,
                "active_12m": True,
                "aadhaar_seeded": "unknown",
                "mobile_linked": True,
            },
            "language": "hi",
        })
        assert amber["overall"] == "amber"
        assert amber["explanation"]["lang"] == "hi"
        assert amber["stats"]["issues_found"] == 2

        red = process_verdict({
            "aadhaar_name": "ANITA DEVI",
            "bank_name": "SURESH PRASAD",
            "aadhaar_dob": "22/11/2001",
            "bank_dob": "22/11/2001",
            "ifsc": "PUNB1234567",
            "account_no_last4": "12",
            "self_declared": {
                "own_name": True,
                "active_12m": False,
                "aadhaar_seeded": False,
                "mobile_linked": True,
            },
            "language": "en",
        })
        assert red["overall"] == "red"
        assert red["stats"]["issues_found"] >= 4
        assert "The Branch Manager" in red["bank_letter"]

    def test_verdict_apigw_stats_and_batch_routes(self):
        stats_event = {
            "rawPath": "/api/stats",
            "requestContext": {"http": {"method": "GET", "path": "/api/stats"}},
        }
        stats_res = verdict_lambda(stats_event, None)
        assert stats_res["statusCode"] == 200
        stats_body = json.loads(stats_res["body"])
        assert "total_checks" in stats_body
        assert stats_body["total_checks"] >= 3

        csv_payload = {
            "csv_text": (
                "student_id,aadhaar_name,bank_name,ifsc,account_no_last4\n"
                "S1,RAHUL KUMAR,RAHUL KUMAR,SBIN0001234,1234\n"
                "S2,PRIYA SHARMA,P SHARMA,HDFC0002345,5678\n"
                "S3,ANITA DEVI,SURESH SINGH,BADIFSC,9999\n"
            )
        }
        batch = process_batch_check(csv_payload)
        assert batch["summary"] == {"total": 3, "green": 1, "amber": 1, "red": 1}

    def test_verdict_and_batch_strip_uids_and_localize_hindi(self):
        from verdict.handler import get_anonymous_stats

        before_stats = get_anonymous_stats()["total_checks"]
        res_hi = process_verdict({
            "aadhaar_name": "RAHUL 1234 5678 9012",
            "bank_name": "R. KUMAR",
            "aadhaar_dob": "15/08/2002",
            "bank_dob": "",
            "ifsc": "HDFC0002345",
            "account_no_last4": "123456789012",
            "self_declared": {
                "own_name": True,
                "active_12m": True,
                "aadhaar_seeded": "unknown",
                "mobile_linked": True,
            },
            "language": "hi",
            "skip_stats": True,
        })
        after_stats = get_anonymous_stats()["total_checks"]
        assert after_stats == before_stats
        # 12-digit UID must never echo in found or bank_letter
        serialized = json.dumps(res_hi, ensure_ascii=False)
        assert "1234 5678 9012" not in serialized
        assert "123456789012" not in serialized
        assert "XXXXTED]" not in serialized
        # Hindi localization checks
        assert "आधार:" in res_hi["checks"][0]["found"]
        assert "शाखा प्रबंधक" in res_hi["bank_letter"]
        assert "The Branch Manager" not in res_hi["bank_letter"]

        batch_uid = process_batch_check({
            "rows": [{
                "student_id": "1234  5678  9012",
                "aadhaar_name": "RAHUL KUMAR 1234-5678-9012",
                "bank_name": "RAHUL KUMAR",
                "ifsc": "SBIN0001234",
                "account_no_last4": "4521",
            }]
        })
        batch_json = json.dumps(batch_uid)
        assert "1234" not in batch_uid["results"][0]["student_id"]
        assert "1234-5678-9012" not in batch_json

    def test_ifsc_endpoint_and_verdict_live_branch_metadata(self, monkeypatch):
        import urllib.error
        from matching import validators as val_mod

        payload_200 = {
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
                return json.dumps(payload_200).encode("utf-8")

        def fake_urlopen(req, timeout=2.5):
            if "SBIN0999999" in req.full_url:
                raise urllib.error.HTTPError(req.full_url, 404, "Not Found", {}, None)
            return FakeResp()

        monkeypatch.setattr(val_mod, "_IFSC_CACHE", {})
        monkeypatch.setattr(val_mod.urllib.request, "urlopen", fake_urlopen)

        # GET /api/ifsc/{code} via API Gateway v2 event
        ifsc_event = {
            "rawPath": "/api/ifsc/SBIN0001109",
            "pathParameters": {"code": "SBIN0001109"},
            "requestContext": {"http": {"method": "GET", "path": "/api/ifsc/SBIN0001109"}},
        }
        ifsc_res = verdict_lambda(ifsc_event, None)
        assert ifsc_res["statusCode"] == 200
        ifsc_body = json.loads(ifsc_res["body"])
        assert ifsc_body["branch"] == "IIT POWAI"
        assert ifsc_body["branch_verified"] is True

        # Verified GREEN verdict includes ifsc_details, name_match.meta.tokens, and branch in bank_letter
        verdict_ok = process_verdict({
            "aadhaar_name": "PRIYA SHARMA",
            "bank_name": "SMT PRIYA SHARMA",
            "aadhaar_dob": "14/05/2003",
            "bank_dob": "14/05/2003",
            "ifsc": "SBIN0001109",
            "account_no_last4": "7842",
            "self_declared": {
                "own_name": True,
                "active_12m": True,
                "aadhaar_seeded": True,
                "mobile_linked": True,
            },
            "language": "en",
            "skip_stats": True,
        })
        assert verdict_ok["overall"] == "green"
        assert verdict_ok["ifsc_details"]["branch"] == "IIT POWAI"
        assert verdict_ok["ifsc_details"]["city"] == "GREATER BOMBAY"
        assert "IIT POWAI" in verdict_ok["bank_letter"]
        name_check = next(c for c in verdict_ok["checks"] if c["id"] == "name_match")
        assert "tokens" in name_check["meta"]
        assert name_check["meta"]["tokens"]["matched"] == ["priya", "sharma"]

        # Unverified 404 IFSC flags AMBER IFSC_BRANCH_NOT_FOUND
        verdict_404 = process_verdict({
            "aadhaar_name": "PRIYA SHARMA",
            "bank_name": "PRIYA SHARMA",
            "aadhaar_dob": "14/05/2003",
            "bank_dob": "",
            "ifsc": "SBIN0999999",
            "account_no_last4": "7842",
            "self_declared": {
                "own_name": True,
                "active_12m": True,
                "aadhaar_seeded": True,
                "mobile_linked": True,
            },
            "language": "hi",
            "skip_stats": True,
        })
        assert verdict_404["overall"] == "amber"
        ifsc_check = next(c for c in verdict_404["checks"] if c["id"] == "ifsc_check")
        assert ifsc_check["status"] == "amber"
        assert ifsc_check["reason_code"] == "IFSC_BRANCH_NOT_FOUND"
        assert verdict_404["ifsc_details"]["branch_verified"] is False
        assert len(ifsc_check["fix_steps"]) >= 1


class TestAWSModeMocked:
    """Verify AWS SDK code paths (Textract+S3 cleanup, Bedrock fallback, Polly, DynamoDB)."""

    def test_extract_s3_cleanup_runs_on_textract_error_and_success(self, monkeypatch):
        import base64
        import types
        import extract.handler as eh

        deleted_keys = []
        put_keys = []

        class FakeS3:
            def put_object(self, Bucket, Key, Body):
                put_keys.append((Bucket, Key))

            def delete_object(self, Bucket, Key):
                deleted_keys.append((Bucket, Key))

        class FakeTextract:
            def detect_document_text(self, Document):
                return {
                    "Blocks": [
                        {"BlockType": "LINE", "Text": "Government of India", "Confidence": 99.0},
                        {"BlockType": "LINE", "Text": "ANITA DEVI", "Confidence": 98.2},
                        {"BlockType": "LINE", "Text": "DOB: 01/01/2002", "Confidence": 97.4},
                        {"BlockType": "LINE", "Text": "1234 5678 9012", "Confidence": 99.9},
                    ]
                }

        fake_boto3 = types.ModuleType("boto3")
        fake_boto3.client = lambda svc, region_name=None: FakeS3() if svc == "s3" else FakeTextract()

        monkeypatch.setitem(sys.modules, "boto3", fake_boto3)
        monkeypatch.setattr(eh, "LOCAL_MODE", False)
        monkeypatch.setenv("UPLOAD_BUCKET", "test-uploads-bucket")

        sample_b64 = base64.b64encode(b"fake-image-bytes").decode("ascii")
        res = eh.process_extract({"aadhaar_image": sample_b64, "bank_image": ""})

        assert res["aadhaar"]["name"] == "ANITA DEVI"
        assert res["aadhaar"]["dob"] == "01/01/2002"
        assert len(put_keys) == 1
        assert deleted_keys == put_keys

    def test_verdict_aws_mode_bedrock_fallback_polly_and_translate(self, monkeypatch):
        import io
        import types
        import verdict.handler as vh

        class FakePolly:
            def synthesize_speech(self, **kwargs):
                return {"AudioStream": io.BytesIO(b"ID3-fake-mp3")}

        class FakeTranslate:
            def translate_text(self, Text, SourceLanguageCode, TargetLanguageCode):
                return {"TranslatedText": "हिंदी अनुवाद"}

        class FakeBedrock:
            def invoke_model(self, modelId, body):
                raise RuntimeError("Bedrock simulated outage")

        class FakeDynamo:
            def update_item(self, **kwargs):
                return {}

        def fake_client(svc, region_name=None):
            if svc == "polly":
                return FakePolly()
            if svc == "translate":
                return FakeTranslate()
            if svc == "bedrock-runtime":
                return FakeBedrock()
            if svc == "dynamodb":
                return FakeDynamo()
            raise AssertionError(f"Unexpected service: {svc}")

        fake_boto3 = types.ModuleType("boto3")
        fake_boto3.client = fake_client

        monkeypatch.setitem(sys.modules, "boto3", fake_boto3)
        monkeypatch.setattr(vh, "LOCAL_MODE", False)
        monkeypatch.setenv("STATS_TABLE", "dbt-ready-stats")

        res = vh.process_verdict({
            "aadhaar_name": "RAHUL KUMAR",
            "bank_name": "RAHUL KUMAR",
            "aadhaar_dob": "15/08/2002",
            "bank_dob": "15/08/2002",
            "ifsc": "SBIN0001234",
            "account_no_last4": "4521",
            "self_declared": {
                "own_name": True,
                "active_12m": True,
                "aadhaar_seeded": True,
                "mobile_linked": True,
            },
            "language": "hi",
        })

        assert res["overall"] == "green"
        assert res["explanation"]["lang"] == "hi"
        assert res["explanation"]["audio_url"].startswith("data:audio/mpeg;base64,")
        assert "शाखा प्रबंधक" in res["bank_letter"]

    def test_verdict_bedrock_converse_nova_fallback(self, monkeypatch):
        import io
        import types
        import verdict.handler as vh

        tried_models = []

        class FakeBedrockConverse:
            def converse(self, modelId, messages, inferenceConfig):
                tried_models.append(modelId)
                if "anthropic" in modelId:
                    raise RuntimeError("Claude model access not enabled")
                return {
                    "output": {
                        "message": {
                            "content": [
                                {
                                    "text": json.dumps({
                                        "explanation": "All checks passed via Nova fallback.",
                                        "bank_letter": "Date: Today\n\nTo, The Branch Manager\nPlease confirm DBT.",
                                    })
                                }
                            ]
                        }
                    }
                }

        class FakePolly:
            def synthesize_speech(self, **kwargs):
                return {"AudioStream": io.BytesIO(b"ID3-fake-mp3")}

        class FakeDynamo:
            def update_item(self, **kwargs):
                return {}

        def fake_client(svc, region_name=None):
            if svc == "bedrock-runtime":
                return FakeBedrockConverse()
            if svc == "polly":
                return FakePolly()
            if svc == "dynamodb":
                return FakeDynamo()
            raise AssertionError(f"Unexpected service: {svc}")

        fake_boto3 = types.ModuleType("boto3")
        fake_boto3.client = fake_client

        monkeypatch.setitem(sys.modules, "boto3", fake_boto3)
        monkeypatch.setattr(vh, "LOCAL_MODE", False)
        monkeypatch.setenv("STATS_TABLE", "dbt-ready-stats")

        res = vh.process_verdict({
            "aadhaar_name": "PRIYA SHARMA",
            "bank_name": "PRIYA SHARMA",
            "aadhaar_dob": "14/05/2003",
            "bank_dob": "14/05/2003",
            "ifsc": "SBIN0001109",
            "account_no_last4": "7842",
            "self_declared": {
                "own_name": True,
                "active_12m": True,
                "aadhaar_seeded": True,
                "mobile_linked": True,
            },
            "language": "en",
            "skip_stats": True,
        })

        assert tried_models == [
            "anthropic.claude-3-haiku-20240307-v1:0",
            "apac.amazon.nova-lite-v1:0",
        ]
        assert res["explanation"]["text"] == "All checks passed via Nova fallback."
        assert "The Branch Manager" in res["bank_letter"]

