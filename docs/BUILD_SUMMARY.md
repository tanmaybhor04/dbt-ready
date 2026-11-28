# DBT Ready — AWS Build Summary

**Project:** DBT Ready — Scholarship Payment Pre-Check  
**Event:** IIT Bombay Techfest — Campus to Cloud Hackathon (AWS-Sponsored)  
**Live Prototype URL:** [http://dbt-ready-frontend-034270358414-prod.s3-website.ap-south-1.amazonaws.com](http://dbt-ready-frontend-034270358414-prod.s3-website.ap-south-1.amazonaws.com)  
**AWS API Gateway Endpoint:** `https://dxkqt7awbg.execute-api.ap-south-1.amazonaws.com/api`  
**Primary Region:** `ap-south-1` (Asia Pacific — Mumbai)  
**IaC Template:** [`infrastructure/template.yaml`](../infrastructure/template.yaml)

---

## AWS Services Used

### Core Processing
1. **Amazon Textract (`detect_document_text`)**  
   Extracts line-by-line text and confidence scores from Aadhaar card and bank passbook images. Every extracted line passes through an immediate 12-digit Aadhaar regex redactor (`strip_aadhaar_numbers`) before parsing so UID numbers never leave the extraction boundary.
2. **AWS Lambda (`ExtractFunction` & `VerdictFunction`)**  
   Two Python 3.12 serverless functions (512 MB memory, 30s timeout, `x86_64`) packaged cleanly from `../backend/` so both handlers share the `matching/` normalization, Jaro-Winkler / token-sort engine (with structured token-diff output), field validators, and 10-reason bilingual knowledge base. `VerdictFunction` runs outside a VPC (non-VPC), enabling direct outbound HTTPS requests to the public RBI/Razorpay IFSC directory (`https://ifsc.razorpay.com/{code}`) with in-memory caching and deterministic `IFSC_BANK_CODES` prefix-map fallback—requiring zero NAT Gateway infrastructure or cost.
3. **Amazon API Gateway (HTTP API v2)**  
   Unified `$default` stage HTTP API with CORS enabled exposing:
   - `POST /api/extract` → `ExtractFunction`
   - `POST /api/verdict` → `VerdictFunction`
   - `GET /api/ifsc/{code}` → `VerdictFunction` (live RBI IFSC branch/city/state lookup)
   - `GET /api/stats` → `VerdictFunction`
   - `POST /api/batch-check` → `VerdictFunction`
   - `GET /api/health` → `VerdictFunction` (also powers the live status pill in the in-app **AWS Architecture & Privacy Inspector** modal)

### Intelligence & Accessibility
4. **Amazon Bedrock (`anthropic.claude-3-haiku-20240307-v1:0` + `apac.amazon.nova-lite-v1:0` fallback)**  
   Uses the Bedrock **Converse API** (with `invoke_model` compatibility) to generate concise, supportive plain-language explanations and tailored formal letters to Bank Branch Managers from sanitized check summaries (`check`, `status`, `reason_code`). Automatically falls back through `BEDROCK_MODEL_ID`, Amazon Nova Lite inference profiles, and finally deterministic templates in `matching/knowledge_base.py` if Bedrock access is throttled or unavailable.
5. **Amazon Translate**  
   Translates dynamic English explanations into natural Hindi (`en` → `hi`) when Hindi is selected, paired with curated Hindi templates as fallback.
6. **Amazon Polly**  
   Synthesizes MP3 audio explanations (`Kajal` neural voice for `hi-IN` and `en-IN`, with automatic fallback to `Aditi` / `Joanna` standard voices) and returns an inline `data:audio/mpeg;base64,...` data URI directly to the browser—avoiding any persistent audio files in S3.

### Storage & Hosting
7. **Amazon S3 (`UploadsBucket` & `FrontendBucket`)**  
   - **Uploads Bucket (`dbt-ready-uploads-<account>-<env>`)**: Private, AES-256 encrypted temporary staging bucket. Objects (`tmp-extract/<uuid>.jpg`) are deleted inside a `finally:` block immediately after Textract completes, backed by a **1-day S3 Lifecycle Expiration rule** (`AutoDeleteUploadedDocumentsAfter1Day`).
   - **Frontend Bucket (`dbt-ready-frontend-<account>-<env>`)**: Private bucket serving the built React + Vite + Tailwind SPA exclusively through CloudFront OAC.
8. **Amazon DynamoDB (`dbt-ready-stats`)**  
   On-demand (`PAY_PER_REQUEST`) table with partition key `stat_key` (String) storing **only** anonymous aggregate counters (`stat_key = "global"` for `total_checks`, `green_count`, `amber_count`, `red_count`, and `issue#<code>` for issue tallies). Zero student PII is ever written.
9. **Amazon CloudFront (HTTPS CDN + OAC)** *(Amplify-compatible SPA)*  
   Serves the React frontend globally over HTTPS (`redirect-to-https`, HTTP/2, `PriceClass_200` for India edge locations) using Origin Access Control (OAC) to keep S3 private, plus a `/api/*` cache-disabled behavior routing seamlessly to API Gateway. *(The static bundle in `frontend/` can also be hosted directly on AWS Amplify if preferred.)*

### Observability & Cost Guardrails
10. **Amazon CloudWatch Logs & AWS Budgets**  
    - Explicit `AWS::Logs::LogGroup` resources with **7-day retention**; handlers log only status codes and aggregate verdicts (zero PII or request bodies).
    - `AWS::Budgets::Budget` sets a **$10/month cost cap** with automated email alerts at **80% actual** and **100% forecasted** spend when `AlertEmail` is supplied.

---

## Why These Services?

- **Zero Idle Cost & Free Tier Fit:** Every component (Lambda, HTTP API, DynamoDB on-demand, S3, CloudFront, Budgets) scales to zero when idle and operates cleanly within AWS Free Tier limits.
- **Least-Privilege Security Boundaries:** `ExtractFunctionRole` can only invoke Textract and temporarily put/get/delete objects in `UploadsBucket` (no DynamoDB, Bedrock, Translate, or Polly access). `VerdictFunctionRole` can only access `StatsTable`, Bedrock `InvokeModel`, Translate, and Polly (no S3 uploads or Textract access).
- **Privacy by Architecture:** Stripping 12-digit Aadhaar numbers immediately in memory, deleting temp uploads in `finally:`, enforcing 1-day S3 lifecycle expiry, returning Polly audio inline via base64, and persisting only aggregate counters eliminates PII exposure at rest.
- **Resilience via Deterministic Fallbacks:** If Bedrock or Translate is unavailable in a given account/region, `verdict/handler.py` seamlessly falls back to curated English/Hindi templates in `knowledge_base.py`, and the frontend falls back to the browser's Web Speech API when offline/local.
- **Mumbai (`ap-south-1`) Regional Alignment:** Amazon Textract, Amazon Translate, Amazon Polly (including `Kajal` neural voice), and Amazon Bedrock are supported in `ap-south-1`. Both `BedrockModelId` and `BedrockRegion` are parameterized in `template.yaml` so teams can verify model access in `ap-south-1` (or route Bedrock to another region if needed without touching code).

---

## Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Student / College Browser (Mobile-First SPA)"]
        UI["React 18 + Tailwind + Framer Motion<br/>English / हिन्दी + Web Speech Fallback"]
    end

    subgraph Edge["Edge & Hosting (AWS)"]
        CF["Amazon CloudFront (HTTPS + OAC)"]
        S3F["Amazon S3: Frontend Bucket (Private, AES-256)"]
        APIGW["Amazon API Gateway HTTP API ($default + CORS)"]
    end

    subgraph Compute["Serverless Backend (Python 3.12 · 512MB · 30s)"]
        EX["Lambda: ExtractFunction<br/>(/api/extract)"]
        VD["Lambda: VerdictFunction (Non-VPC)<br/>(/api/verdict, /api/ifsc/code, /api/stats,<br/>/api/batch-check, /api/health)"]
    end

    subgraph AWS_AI_Data["AI, Storage, External IFSC & Guardrails"]
        S3U["Amazon S3: Uploads Bucket<br/>(Immediate Delete + 1-Day Lifecycle)"]
        TXT["Amazon Textract<br/>(OCR + 12-Digit UID Redaction)"]
        IFSC["Public RBI / Razorpay IFSC API<br/>(ifsc.razorpay.com · Prefix Fallback)"]
        BED["Amazon Bedrock<br/>(Claude 3 Haiku + Template Fallback)"]
        TRN["Amazon Translate (EN → HI)"]
        POL["Amazon Polly (MP3 Base64 Data URI)"]
        DDB["Amazon DynamoDB: dbt-ready-stats<br/>(Anonymous Counters Only)"]
        CW["CloudWatch Logs (7-Day Retention, No PII)"]
        BUD["AWS Budgets ($10/mo Alert)"]
    end

    UI -->|HTTPS| CF
    CF -->|Static Bundle| S3F
    CF -->|/api/*| APIGW
    UI -.->|VITE_API_URL| APIGW

    APIGW --> EX
    APIGW --> VD

    EX -->|Temp Stage + Delete| S3U
    EX -->|DetectDocumentText| TXT

    VD -->|Outbound HTTPS Branch Lookup| IFSC
    VD -->|Explanation & Bank Letter| BED
    VD -->|Hindi Translation| TRN
    VD -->|Voice Audio| POL
    VD -->|Aggregate Counts| DDB

    EX --> CW
    VD --> CW
    BUD -.->|Cost Guardrail| Compute
```

---

## Cost Estimate (AWS Free Tier Alignment)

Assuming pilot/hackathon usage (~1,000 student checks/month):

| Service | Estimated Monthly Usage | AWS Free Tier Allowance | Estimated Monthly Cost |
|---------|------------------------|-------------------------|------------------------|
| **AWS Lambda** | ~2,000 invocations (512 MB, ~1–2s avg) | 1M requests + 400,000 GB-seconds/month (Always Free) | **$0.00** |
| **Amazon API Gateway (HTTP API)** | ~2,000–3,000 requests | 1M HTTP API calls/month (first 12 months) | **$0.00** |
| **Amazon Textract** | ~1,000 pages (`DetectDocumentText`) | 1,000 pages/month (first 3 months) | **$0.00** |
| **Amazon S3** | < 100 MB frontend + transient temp uploads (1-day expiry) | 5 GB storage, 20K GET, 2K PUT (first 12 months) | **$0.00** |
| **Amazon DynamoDB** | < 1 MB (aggregate stat rows only), < 2,000 writes/reads | 25 GB storage + 25 WCU / 25 RCU (Always Free) | **$0.00** |
| **Amazon CloudFront** | < 5 GB data transfer | 1 TB data transfer out/month (Always Free) | **$0.00** |
| **Amazon Translate & Polly** | Short explanation snippets (~300–500 chars/check) | 2M chars Translate + 5M standard / 1M neural chars Polly (first 12 months) | **$0.00** |
| **Amazon Bedrock (Claude 3 Haiku)** | ~1,000 short JSON prompts (pay-per-token; optional with template fallback) | Pay-per-token (~$0.25/1M input, ~$1.25/1M output) | **< $0.50** *(~$0 with template fallback)* |
| **AWS Budgets** | 1 budget rule ($10/mo threshold) | First 2 budgets free | **$0.00** |

**Total Estimated Cost:** **~$0.00 – $0.50 / month** (safely guarded by the automated `$10` monthly `AWS::Budgets::Budget` alert).
