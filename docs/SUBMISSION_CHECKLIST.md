# DBT Ready — Hackathon Submission Checklist (Section 11)

**Event:** Techfest IIT Bombay — Campus to Cloud Hackathon (AWS-Sponsored)  
**Round 1 Deadline:** **30 November 2026, 11:59 PM IST** *(Target internal submission by **3:00 PM IST** to avoid last-minute portal congestion)*  
**Demo Day (Top 35 Teams):** **17 December 2026** at IIT Bombay (**3-minute live demo + 2-minute Q&A**)

---

## Critical Disqualification Rules (Verify First!)

- [ ] **Team Leader Only Submission:** Only the registered **Team Leader** may submit on `techfest.org`. Any submission made by another team member is **invalid**.
- [ ] **AWS Builder Center Profiles:** **Every** team member has created an AWS Builder Center profile, claimed their unique alias, and completed **SheerID student verification**.
- [ ] **Live Prototype Uptime:** The deployed AWS CloudFront + API Gateway URL works cleanly and will remain online through **Demo Day on 17 December 2026** (guarded by the `$10` monthly `AWS::Budgets::Budget` alert).
- [ ] **Zero Real PII in Repo or Video:** Verify no real student Aadhaar numbers, passbook photos, or credentials exist anywhere in GitHub, the Google Drive folder, or the demo video.

---

## Single Google Drive Folder Checklist

Create **one** Google Drive folder, set sharing permissions to **"Anyone with the link can view"**, and verify all **6 items** inside:

- [ ] **1. Live Prototype URL** (`Live_Prototype_URL.txt` or top of doc)  
  - Deployed AWS CloudFront HTTPS URL (`https://<dist-id>.cloudfront.net`)  
  - Verified `/api/health` returns `{"status": "ok", "local_mode": false}`
- [ ] **2. Idea Brief** (export/copy of [`docs/IDEA_BRIEF.md`](./IDEA_BRIEF.md))  
  - Clearly covers Problem (verified facts only), Who It's For, How It Works, Honest Scope, Impact, and What's Next.
- [ ] **3. Build Summary** (export/copy of [`docs/BUILD_SUMMARY.md`](./BUILD_SUMMARY.md))  
  - Lists all AWS services used (`Textract`, `Lambda`, `API Gateway`, `Bedrock`, `Translate`, `Polly`, `S3`, `DynamoDB`, `CloudFront`, `CloudWatch`, `Budgets`), why each was chosen, architecture diagram, and Free Tier cost estimate.
- [ ] **4. Public Code Repository Link**  
  - Public GitHub repo URL containing full source (`backend/`, `frontend/`, `infrastructure/`, `docs/`, `.gitignore`, and `README.md`).
- [ ] **5. Demo Video (< 3 minutes)**  
  - Follows [`docs/DEMO_VIDEO_SCRIPT.md`](./DEMO_VIDEO_SCRIPT.md) (`0:00–3:00`).  
  - Shows mobile UI, Red → Fix Steps + Bank Letter → Green + Hindi voice audio, 1 AWS architecture + privacy slide, and real testing results (no fabricated stats).
- [ ] **6. Sources & Team Builder Center Aliases (`Sources_and_Team.md`)**  
  - All verified Section 2 URLs:
    - `https://scholarships.gov.in` (NSP scheme guidelines on name mismatch rejection)
    - `https://www.buddy4study.com/article/nsp-payment-success-but-money-not-received-in-bank`
    - `https://manipurobcsc.mn.gov.in/?p=2854` (1,428 students notice)
    - CAG Odisha Post-Matric Scholarship DBT Performance Audit report
    - `https://www.careerindia.com/news/nsp-payment-rejection-2026-fix-pfms-beneficiary-type-errors-delhi-students-011-67487.html` (22 Oct 2026)
    - Ipsos *What Worries the World* (Sept 2026)
  - Every team member's full name, email, **AWS Builder Center Alias**, and SheerID verification confirmation.

---

## Techfest Submission Form Checklist

When the Team Leader submits on `techfest.org`:
- [ ] Paste the shared Google Drive folder URL into the **`Submission Link`** field.
- [ ] Double-check link permissions in an **Incognito browser window** before clicking Submit.
- [ ] Enter the Team Leader's / team's **AWS Builder Center alias**.
- [ ] Paste concise **Idea Summary** and **Live Prototype URL**.
- [ ] Save confirmation screenshot / submission receipt immediately.

---

## Pre-Submission Technical Verification

Run these checks right before recording the demo video and submitting:

- [ ] **Backend Unit & Handler Tests:**
  ```bash
  cd backend && pip install -r requirements-dev.txt && python -m pytest tests/ -v
  ```
- [ ] **Frontend Production Build:**
  ```bash
  cd frontend && npm install && npm run build
  ```
- [ ] **AWS SAM Deployment & Smoke Test:**
  - Linux / macOS / Git Bash:
    ```bash
    ./infrastructure/deploy.sh dbt-ready ap-south-1 your-email@example.com
    ```
  - Windows PowerShell *(no Docker needed — `backend/requirements.txt` stays Lambda-pure stdlib)*:
    ```powershell
    .\infrastructure\deploy.ps1 -StackName dbt-ready -Region ap-south-1 -AlertEmail your-email@example.com
    ```
  - Smoke checks:
    ```bash
    curl -s https://<api-id>.execute-api.ap-south-1.amazonaws.com/api/health
    curl -s https://<api-id>.execute-api.ap-south-1.amazonaws.com/api/ifsc/SBIN0001109
    curl -s https://<api-id>.execute-api.ap-south-1.amazonaws.com/api/stats
    ```
- [ ] **Bedrock & Polly Check in `ap-south-1`:**  
  Confirm `VerdictFunction` returns non-empty explanation and plays Hindi/English voice audio (`Polly` MP3 or fallback) on the deployed CloudFront URL.
- [ ] **Privacy Sanity Check in AWS Console:**  
  Confirm `UploadsBucket` is empty / auto-expiring after 1 day, CloudWatch logs contain zero PII, and `StatsTable` only holds `global` / `issue#*` counters.

---

## Judging Weights Reminder

| Criterion | Weight |
|-----------|--------|
| **Bharat Impact** | **30%** |
| **Working AWS Build** | **25%** |
| **Innovation & Originality** | **25%** |
| **Demo & Storytelling** | **20%** |
