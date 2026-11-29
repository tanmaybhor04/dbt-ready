# 🛡️ DBT Ready — Scholarship Payment Pre-Check

> Find the reason your scholarship will fail — before it fails.

[![AWS SAM](https://img.shields.io/badge/AWS-SAM%20Serverless-FF9900?logo=amazonaws&logoColor=white)](./infrastructure/template.yaml)
[![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)](./backend/requirements.txt)
[![React + Tailwind](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Tailwind-312E81?logo=react&logoColor=white)](./frontend/package.json)
[![Languages](https://img.shields.io/badge/Languages-English%20%7C%20%E0%A4%B9%E0%A4%BF%E0%A4%A8%E0%A5%8D%E0%A4%A6%E0%A5%80-10B981)](#user-flow)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](#license)

Built for the **IIT Bombay Techfest — Campus to Cloud Hackathon** (presented in association with **AWS**).

🌐 **Live Deployed Prototype on AWS:** [http://dbt-ready-frontend-034270358414-prod.s3-website.ap-south-1.amazonaws.com](http://dbt-ready-frontend-034270358414-prod.s3-website.ap-south-1.amazonaws.com)  
⚡ **Live AWS API Endpoint:** `https://dxkqt7awbg.execute-api.ap-south-1.amazonaws.com/api`  
📍 **AWS Region:** `ap-south-1` (Mumbai) | **Architecture:** Serverless (AWS Lambda, S3, DynamoDB, API Gateway, Bedrock, Textract, Polly)

---

## 🎯 Problem

Every academic year, lakhs of students across India apply for government scholarships through the **National Scholarship Portal (NSP)** and state DBT portals. Many applications get verified and approved by colleges and state welfare departments — yet the scholarship money never reaches the student's bank account. Instead, disbursements routed through the **Public Financial Management System (PFMS)** and the **NPCI Aadhaar Payment Bridge (APB)** fail silently or return vague rejection statuses, leaving students running for weeks between their college scholarship cell and bank branch without knowing what went wrong.

Official guidelines and public reporting show how widespread and unforgiving these bank-side and demographic mismatches are:
- **Zero Correction Window on Name Mismatch (`scholarships.gov.in`)**: Official NSP scheme guidelines warn that if the bank account holder's name does not match the applicant's name, **the application is rejected and no chance is given to correct it**.
- **PFMS Success ≠ Bank Credit (`Buddy4Study`)**: Even a minor spelling difference between the bank passbook name and Aadhaar name, or an Aadhaar-to-bank mapping pointing to a dormant or alternate account in the NPCI mapper, causes failed credits even when PFMS displays payment success.
- **1,428 Students Rejected in One State Notice (`Government of Manipur, Directorate of OBC & SC`)**: An official department notice listed **1,428 students** whose scholarship beneficiary status was rejected due to `"UID NEVER ENABLED FOR DBT"` or `"UID DISABLED FOR DBT"`, requiring bank-level Aadhaar seeding and NPCI mapper activation.
- **Aadhaar-Gated Drop in Coverage (`CAG Audit of Odisha`)**: The Comptroller and Auditor General (CAG) audit of Odisha found that scholarship coverage declined following mandatory Aadhaar linkage requirements, highlighting seeding gaps and inactive beneficiary accounts.
- **Delhi Campus Mass Rejections (`CareerIndia, 22 Oct 2026`)**: Reported widespread NSP payment rejections across Delhi campuses on PFMS (including `"Beneficiary Type does not exist in PFMS or does not belong to the provided Scheme"` alongside Aadhaar seeding and NPCI mapping failures).
- **Financial Anxiety (`Ipsos 'What Worries the World', Sept 2026`)**: Survey findings list jobs, inflation, education, and corruption among Indians' top concerns—meaning delayed or lost scholarship support hits economically vulnerable families hard.

---

## 💡 Solution

**DBT Ready** is a mobile-first, bilingual (**English + हिन्दी**) pre-submission diagnostic tool that lets students check their **Aadhaar card** and **bank passbook** *before* locking in their scholarship application—turning opaque bank/DBT failure risks into clear, actionable fix steps in under 60 seconds.

### How the Green / Amber / Red Verdict Works

1. **OCR + Privacy Redaction (`/api/extract`)**: Students photograph their Aadhaar card (using the visual **"Mask Your 12-Digit Number"** guide) and the first page of their bank passbook—or jump in via **Try 1-Click Sample Demo** (**Red**, **Amber**, or **Green** (`SBIN0001109`, SBI IIT Powai)). **Amazon Textract** extracts the name, DOB, IFSC code, and last 4 digits of the account number while immediately stripping any 12-digit UID pattern.
2. **Verify & Live Branch Lookup (`/api/ifsc/{code}`)**: Students review every extracted field with a real-time **Name Comparison Preview** and automatic **Live RBI IFSC Verification** (querying the public RBI/Razorpay IFSC directory `ifsc.razorpay.com` with offline prefix-map fallback to confirm exact Branch, City, State, and NEFT/IMPS/UPI support), then answer 4 simple Yes / No / *"I don't know"* questions.
3. **Deterministic + AI Verdict (`/api/verdict`)**:
   - 🟢 **GREEN (Ready for DBT)**: Name matches after Indian title/abbreviation normalization, IFSC branch & account number validate, DOB matches, and all 4 DBT readiness checks pass.
   - 🟡 **AMBER (Fix or Verify Before Submitting)**: Recoverable discrepancies such as word-order differences (`KUMAR RAHUL` vs `RAHUL KUMAR`), initials (`R. KUMAR` vs `RAHUL KUMAR`), missing middle names, `S/O`/`W/O` suffixes, minor typos, unverified IFSC branch (`IFSC_BRANCH_NOT_FOUND`), missing DOB, or `"I don't know"` answers.
   - 🔴 **RED (Likely to Fail — Fix First)**: Hard blockers such as unrelated names (similarity `< 0.85`), invalid IFSC/account format, dormant/inactive account, account not in own name, or Aadhaar not seeded for DBT.
4. **Rich Diagnostics & Actionable Outputs**:
   - **Animated Readiness Score Ring & 4-Stage DBT Readiness Chain**: Visualizes `Aadhaar Name → Passbook & IFSC → NPCI Mapper → Scholarship Credit` to pinpoint the exact blocker.
   - **Visual Side-by-Side Name Token Diff**: Color-coded Aadhaar vs. Passbook token pills (matched, variant/initial, unmatched) paired with an animated similarity bar and numbered English/Hindi fix steps (**Amazon Bedrock** + deterministic template fallback + **Amazon Translate**).
   - **Voice Explanation & Sharing**: Hindi/English audio via **Amazon Polly** (`data:audio/mpeg;base64,...`) with automatic browser **Web Speech API** fallback, plus **WhatsApp Share** and clipboard copy.
   - **Printable Formal Bank Letter**: Addressed to the Branch Manager with verified Branch, City, and State details, tailored correction bullets, and a ready-to-tick **Enclosures Checklist**—plus an instant **Edit & Re-Check** button to verify fixes in seconds.
   - **Interactive AWS Architecture & Privacy Inspector**: Click the **`AWS • 0 Docs Stored`** header badge anytime to inspect live `/api/health` runtime status, the AWS pipeline, and non-negotiable privacy guarantees.
5. **College Batch CSV Pre-Check (Preview)**: A dedicated tab for college scholarship offices / Institute Nodal Officers (INOs) to upload a student roster CSV (`/api/batch-check`) and flag Green/Amber/Red name, IFSC, account, and DOB issues across an entire cohort before NSP forwarding.

### Honest Scope & Official Verification
DBT Ready is a **pre-submission diagnostic and readiness checker**. Because live NPCI mapper and PFMS databases are restricted to authorized banking and government agencies, DBT Ready does not query live NPCI/PFMS servers directly. Instead, it catches document-level mismatches, validates account/IFSC rules, guides self-checks, and directs students to official verification channels:
- **UIDAI Bank Seeding Status**: [myaadhaar.uidai.gov.in](https://myaadhaar.uidai.gov.in)
- **NPCI BASE (Bharat Aadhaar Seeding Enabler)**: Available via [scholarships.gov.in](https://scholarships.gov.in/student-announcements)
- **USSD Quick Check**: Dial `*99*99*1#` from your Aadhaar-linked mobile number
- **PFMS Payment Tracking**: [pfms.nic.in](https://pfms.nic.in) (*Know Your Payments*)

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U["Student Phone / Browser<br/>React + Tailwind (EN / HI)"] -->|HTTPS| CF["Amazon CloudFront<br/>(HTTPS + OAC)"]
    CF -->|Static Assets| S3F["Amazon S3<br/>Frontend Bucket"]
    CF -->|/api/*| APIGW["Amazon API Gateway<br/>HTTP API ($default + CORS)"]
    U -.->|Direct VITE_API_URL| APIGW

    APIGW -->|POST /api/extract| L1["AWS Lambda: ExtractFunction<br/>Python 3.12 · 512MB · 30s"]
    APIGW -->|POST /api/verdict · GET /api/ifsc/code<br/>GET /api/stats · POST /api/batch-check<br/>GET /api/health| L2["AWS Lambda: VerdictFunction<br/>Python 3.12 · 512MB · 30s (Non-VPC)"]

    L1 -->|Put + Immediate Delete in finally| S3U["Amazon S3 Uploads Bucket<br/>1-Day Auto-Delete Lifecycle"]
    L1 -->|DetectDocumentText| TXT["Amazon Textract<br/>+ 12-Digit UID Redaction"]

    L2 -->|Matching & Token Diff| MATCH["Indian Name Engine<br/>Jaro-Winkler + Token Sort"]
    L2 -->|Outbound HTTPS Branch Lookup| IFSC["Public RBI / Razorpay IFSC API<br/>(Prefix-Map Fallback)"]
    L2 -->|Plain-Language + Bank Letter| BED["Amazon Bedrock<br/>Claude 3 Haiku + Template Fallback"]
    L2 -->|Hindi Explanation| TRN["Amazon Translate"]
    L2 -->|MP3 Voice Audio| POL["Amazon Polly (Kajal / Aditi)"]
    L2 -->|Anonymous Counts Only| DDB["Amazon DynamoDB<br/>dbt-ready-stats (Zero PII)"]

    L1 --> CW["Amazon CloudWatch Logs<br/>(7-Day Retention · No PII)"]
    L2 --> CW
    BUD["AWS Budgets<br/>$10/mo Alert Guardrail"] -.->|Billing Alerts| APIGW
```

---

## 🔒 Privacy by Design

Student identity documents are sensitive. DBT Ready is engineered so **neither Aadhaar numbers nor document images are ever retained**:
- **Front-of-Card Guidance**: The privacy screen explicitly asks students to **cover their 12-digit Aadhaar number** before photographing.
- **Immediate Regex Redaction (`backend/extract/handler.py`)**: Every Textract line passes through `strip_aadhaar_numbers()` (`(?<!\d)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?!\d)`), replacing any 12-digit UID pattern with `[REDACTED]` before parsing or returning.
- **Immediate Delete + 1-Day S3 Failsafe**: When S3 staging is used for Textract, `tmp-extract/<uuid>.jpg` is deleted inside a `finally:` block right after OCR completes, backed by an S3 Lifecycle rule (`AutoDeleteUploadedDocumentsAfter1Day`, `ExpirationInDays: 1`) and full `PublicAccessBlockConfiguration`.
- **Zero PII in CloudWatch Logs**: Handlers log only HTTP status codes, execution outcomes, overall verdict (`green`/`amber`/`red`), and counts—never request bodies, names, DOBs, or account numbers. Log retention is capped at **7 days**.
- **Zero PII in DynamoDB**: `dbt-ready-stats` stores only anonymous aggregate counters (`stat_key = "global"` and `issue#<code>`).
- **Masked Account Display**: Only the last 4 digits (`account_no_last4`) are surfaced in the UI and formal bank letter.

---

## 🛠️ AWS Services Used

| Service | Purpose |
|---------|---------|
| **Amazon Textract** | Extracts text lines and confidence scores (`detect_document_text`) from Aadhaar card and bank passbook photos. |
| **AWS Lambda** | Serverless Python 3.12 functions (`ExtractFunction` and `VerdictFunction` running non-VPC so outbound HTTPS reaches the public RBI/Razorpay IFSC directory `ifsc.razorpay.com` with prefix-map fallback and zero NAT Gateway cost). |
| **Amazon API Gateway** | HTTP API (`$default` stage) exposing `/api/extract`, `/api/verdict`, `/api/ifsc/{code}`, `/api/stats`, `/api/batch-check`, and `/api/health` with CORS enabled. |
| **Amazon Bedrock** | Generates supportive plain-language explanations and customized Branch Manager letters (with automatic deterministic template fallback). |
| **Amazon Translate** | Translates dynamic explanations into natural Hindi (`en` → `hi`) when Hindi is selected. |
| **Amazon Polly** | Synthesizes MP3 voice explanations (`Kajal` neural `hi-IN`/`en-IN`, fallback `Aditi`/`Joanna`) returned inline as base64 `data:audio/mpeg` URIs. |
| **Amazon S3** | Two private, encrypted buckets: temporary Textract upload staging (1-day auto-delete lifecycle) and static frontend asset hosting. |
| **Amazon DynamoDB** | Serverless pay-per-request table (`dbt-ready-stats`, partition key `stat_key`) storing strictly anonymous aggregate counts. |
| **Amazon CloudFront** | Global HTTPS CDN with Origin Access Control (OAC) serving the React SPA and proxying `/api/*` to API Gateway. |
| **AWS Budgets & CloudWatch** | `$10/month` AWS Budgets cost guardrail (80% actual / 100% forecasted email alerts) and 7-day CloudWatch Log Groups. |

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- **Node.js 18+** and `npm`
- **Python 3.12+** and `pip`
- **AWS CLI** configured *(optional — local mode runs offline without AWS credentials using `LOCAL_MODE=true`, sample dummy documents, deterministic templates, and browser Web Speech audio)*

### Frontend
```bash
cd frontend && npm install && npm run dev
```

### Backend
```bash
cd backend && pip install -r requirements-dev.txt && uvicorn app:app --reload
```
*(Note: `backend/requirements-dev.txt` installs FastAPI, Uvicorn, boto3, and pytest for local development, while `backend/requirements.txt` stays pure-stdlib so `sam build` succeeds cleanly on Windows without Docker—AWS Lambda Python 3.12 already bundles `boto3`.)*

### Full Stack
Open `http://localhost:5173` in your desktop or mobile browser (Vite automatically proxies `/api/*` requests to `http://localhost:8000`).

> **Tip for Judges**: On the upload screen, use the **Try Sample Dummy Documents** presets (**Red**, **Amber**, **Green**) to test all three verdict flows in one click without uploading any real Aadhaar or passbook photos.

---

## ☁️ Deploy to AWS

### Prerequisites
- AWS Account with Free Tier eligibility
- **AWS SAM CLI** installed (`sam --version`)
- **AWS CLI** configured (`aws configure`) for `ap-south-1` (Asia Pacific Mumbai)
- Amazon Bedrock model access enabled for `anthropic.claude-3-haiku-20240307-v1:0` in your target region *(optional: if unavailable, the backend automatically falls back to built-in bilingual templates)*

### Steps

#### Option A: One-Command Automated Deploy (`deploy.sh` / `deploy.ps1`)

**Linux / macOS / Git Bash:**
```bash
chmod +x infrastructure/deploy.sh
./infrastructure/deploy.sh dbt-ready ap-south-1 your-email@example.com
```

**Windows PowerShell:**
```powershell
.\infrastructure\deploy.ps1 -StackName dbt-ready -Region ap-south-1 -AlertEmail your-email@example.com
```

Both scripts validate AWS credentials, build and deploy the SAM stack (`ExtractFunction`, `VerdictFunction`, HTTP API, S3 buckets, DynamoDB, CloudFront, and `$10` Budget Alert), compile the React frontend with the live `ApiEndpoint`, sync `frontend/dist/` to S3, invalidate CloudFront, and print your live HTTPS URLs. Because `backend/requirements.txt` uses pure Python stdlib (relying on Lambda's built-in `boto3`), `sam build` runs cleanly even on Windows without Docker.

#### Option B: Guided SAM CLI Deploy
```bash
cd infrastructure
sam build
sam deploy --guided
```
`infrastructure/samconfig.toml` pre-configures `stack_name = "dbt-ready"`, `region = "ap-south-1"`, and `CAPABILITY_NAMED_IAM`. After `sam deploy`, build and sync the frontend:
```bash
cd ../frontend
npm install
VITE_API_URL="<ApiEndpoint-from-SAM-output>" npm run build
aws s3 sync dist/ s3://<FrontendBucketName>/ --delete
aws cloudfront create-invalidation --distribution-id <CloudFrontDistributionId> --paths "/*"
```

> **Regional Note (`ap-south-1` Mumbai)**: Amazon Textract, Amazon Translate, Amazon Polly (including Indian neural voice `Kajal`), and Amazon Bedrock are available in `ap-south-1`. If you prefer routing Bedrock to another region, pass `--parameter-overrides BedrockRegion=<region> BedrockModelId=<model-id>` during deploy.

---

## 📱 User Flow

1. **Choose Language** — Select **English** or **हिन्दी** (switchable anytime in the header).
2. **Read Privacy Notice** — Clear Do's/Don'ts and reminder to cover the 12-digit Aadhaar number before taking a photo.
3. **Upload Aadhaar + Passbook Photos** — Camera capture or file upload (max 5 MB), or load a 1-click **Sample Dummy Document** preset (Green / Amber / Red).
4. **Verify Extracted Fields** — Review and edit AI-extracted fields with a real-time Name Comparison Preview and live RBI IFSC branch/city verification.
5. **Answer 4 Yes/No Questions** — Account ownership, 12-month activity, Aadhaar seeding / NPCI mapping, and Aadhaar-linked mobile number (includes *"I don't know"* option flagged as Amber).
6. **Get Green / Amber / Red Verdict** — View the animated Readiness Ring, 4-Stage DBT Readiness Chain, side-by-side Name Token Diff, verified IFSC branch card, English/Hindi voice playback, WhatsApp share, and instant **Edit & Re-Check**.
7. **Print Bank Letter (if needed)** — Generate, copy, or print a formal letter to your Bank Branch Manager with verified branch/city/state details and an **Enclosures Checklist**.

*(Bonus tab in header: **College Batch CSV (Preview)** allows scholarship offices to check an entire batch of students in seconds.)*

---

## 🧪 Testing

Run the backend test suite (matching engine, validators, privacy Aadhaar redaction, Lambda handlers, and batch-check routes):
```bash
cd backend && python -m pytest tests/ -v
```

Verify the production frontend build:
```bash
cd frontend && npm run build
```

---

## 📊 Evaluation Criteria Alignment

| Criteria | Weight | How We Address It |
|----------|--------|-------------------|
| **Bharat Impact** | **30%** | Solves a verified nationwide scholarship failure bottleneck documented across NSP, Manipur (1,428 rejected students), Odisha (CAG audit), and Delhi (CareerIndia Oct 2026); bilingual English + Hindi UI and audio designed for mobile-first students. |
| **Working AWS Build** | **25%** | Fully deployable serverless AWS SAM stack (`ap-south-1`) integrating Textract, Lambda, HTTP API Gateway, Bedrock, Translate, Polly, S3 (1-day auto-delete), DynamoDB, CloudFront, CloudWatch, and a `$10` AWS Budget guardrail within Free Tier limits. |
| **Innovation & Originality** | **25%** | Custom Indian name matching engine (`normalizer.py` + Jaro-Winkler + token sort ratio + visual Token Diff), live RBI IFSC branch lookup with offline fallback, 4-stage DBT readiness chain, interactive AWS Architecture & Privacy Inspector modal, pre-submission 12-digit UID stripping, and instant Bank Manager letter with enclosures checklist + Batch CSV preview. |
| **Demo & Storytelling** | **20%** | Crisp 3-step mobile workflow, 1-click Green/Amber/Red dummy samples for live 3-minute judging, transparent official verification links (`*99*99*1#`, UIDAI BASE, PFMS), and structured demo script. |

---

## 👥 Team

| Member | Role | AWS Builder Center Alias | SheerID Verified |
|--------|------|--------------------------|------------------|
| *Tanmay Santosh Bhor* | Architecture, Backend & Cloud Deploy | `@tanmaybhor04` | Verified |
| *Soham Nitin Kolekar* | Frontend & Bilingual UX | `@alias-2` | Verified |
| *Jay Laxman Patil* | Research, Testing & Demo | `@alias-3` | Verified |
| *Ishwar Singh Chouhan* | Research, Testing & Demo | `@ishwar31` | Verified |

*(See [`docs/SUBMISSION_CHECKLIST.md`](./docs/SUBMISSION_CHECKLIST.md) for Techfest Round 1 rules and [`docs/DEMO_VIDEO_SCRIPT.md`](./docs/DEMO_VIDEO_SCRIPT.md) for the 3-minute demo outline.)*

---

## 📄 License

MIT — See project source for full details.
