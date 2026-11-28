# DBT Ready — Idea Brief

> **Tagline:** *Find the reason your scholarship will fail — before it fails.*  
> **Event:** IIT Bombay Techfest — Campus to Cloud Hackathon (AWS-Sponsored)  
> **Live Prototype URL:** [http://dbt-ready-frontend-034270358414-prod.s3-website.ap-south-1.amazonaws.com](http://dbt-ready-frontend-034270358414-prod.s3-website.ap-south-1.amazonaws.com)  
> **AWS API Endpoint:** `https://dxkqt7awbg.execute-api.ap-south-1.amazonaws.com/api`  
> **AWS Region:** `ap-south-1` (Mumbai)

---

## The Problem

Every year, lakhs of Indian students apply for government scholarships through the **National Scholarship Portal (NSP)** and state DBT portals. Many get verified by their college and approved by the welfare department — yet the scholarship money never arrives in their bank account. When payments routed through the **Public Financial Management System (PFMS)** and the **NPCI Aadhaar Payment Bridge (APB)** fail, portals either reject the payment or leave students with cryptic codes and no actionable guidance.

Verified public sources show how pervasive and costly these avoidable failures are:
- **Strict Rejection Policy (`scholarships.gov.in`)**: Official NSP scheme guidelines state that if the bank account holder's name does not match the applicant's name, **the application is rejected and no chance is given to correct it**.
- **PFMS Success Does Not Guarantee Credit (`Buddy4Study`)**: Detailed payment troubleshooting shows that even a minor spelling discrepancy between the bank passbook and Aadhaar, or Aadhaar seeding / NPCI APB mapping pointing to a dormant or wrong bank account, stops funds from reaching the student even when PFMS shows payment success ([Buddy4Study Analysis](https://www.buddy4study.com/article/nsp-payment-success-but-money-not-received-in-bank)).
- **1,428 Manipur Students Rejected (`Directorate of OBC & SC, Manipur`)**: An official state notice reported **1,428 students** whose scholarship beneficiary status was rejected due to `"UID NEVER ENABLED FOR DBT"` or `"UID DISABLED FOR DBT"`, requiring bank-branch Aadhaar seeding and NPCI mapper activation ([Manipur OBC/SC Notice](https://manipurobcsc.mn.gov.in/?p=2854)).
- **Coverage Drop Flagged by Audit (`CAG Audit of Odisha`)**: The Comptroller and Auditor General (CAG) audit of Odisha found that scholarship coverage dropped due to the mandatory use of Aadhaar, alongside gaps in bank account seeding and dormant accounts.
- **Mass Rejections in Delhi (`CareerIndia, 22 Oct 2026`)**: Reported mass NSP payment rejections across Delhi campuses on PFMS—such as `"Beneficiary Type does not exist in PFMS or does not belong to the provided Scheme"` alongside Aadhaar seeding and NPCI mapping lapses ([CareerIndia Report](https://www.careerindia.com/news/nsp-payment-rejection-2026-fix-pfms-beneficiary-type-errors-delhi-students-011-67487.html)).
- **Heightened Household Vulnerability (`Ipsos 'What Worries the World', Sept 2026`)**: Jobs, inflation, education, and corruption rank among Indians' top concerns—underscoring why losing an approved scholarship due to a preventable banking mismatch creates severe financial stress.

---

## Who It's For

- **Students from economically weaker sections (EWS, SC, ST, OBC, Minority)** who rely on timely post-matric and merit-cum-means scholarships to pay tuition and hostel fees.
- **First-generation college students** unfamiliar with the difference between normal Aadhaar KYC linking, NPCI DBT mapping, IFSC branch mergers, and account dormancy rules.
- **College scholarship offices & Institute Nodal Officers (INOs)** who verify hundreds of applications before forwarding batches to state and national portals.

---

## How It Works

DBT Ready gives any student with a smartphone a **60-second pre-submission check** in **English or हिन्दी**:

1. **Privacy First & Guided Masking**: Before uploading, students see a clear visual **"Mask Your 12-Digit Number"** guide and can inspect live privacy guarantees anytime in the **AWS Architecture & Privacy Inspector** modal (`AWS • 0 Docs Stored`). The backend automatically redacts any 12-digit UID pattern (`\d{4}[\s-]?\d{4}[\s-]?\d{4}`) from OCR output and deletes temporary S3 objects immediately.
2. **Document Scan (`Amazon Textract`)**: Students upload photos of their **Aadhaar card (name side)** and **bank passbook / cheque (first page)**—or try built-in **1-Click Sample Demo** presets (**Red**, **Amber**, **Green** `SBIN0001109`). Textract extracts Aadhaar Name, DOB, Passbook Name, IFSC Code, and Account Number (last 4 digits only).
3. **Editable Verification + Live RBI IFSC Lookup**: Every extracted field is shown in large, mobile-friendly editable boxes with a real-time **Name Comparison Preview** and automatic **Live RBI IFSC Branch Verification** (`ifsc.razorpay.com` with offline prefix-map fallback) showing exact Branch, City, State, and NEFT/IMPS/UPI tags.
4. **4 Guided DBT Questions**: Students answer four simple Yes / No / *"I don't know"* questions:
   - Is the bank account solely in your own name?
   - Has the account had a transaction in the last 12 months (not dormant)?
   - Have you seeded Aadhaar to this account for NPCI DBT mapping?
   - Is your mobile number linked to your Aadhaar?
5. **Green / Amber / Red Verdict + Visual Token Diff**:
   - **4-Stage DBT Readiness Chain & Score Ring**: Shows `Aadhaar Name → Passbook & IFSC → NPCI Mapper → Scholarship Credit`, pinning down exactly which stage is blocking payout alongside a **Visual Side-by-Side Name Token Diff** (color-coded token pills + similarity score).
   - 🟢 **GREEN**: Name matches after Indian title (`Mr`, `Shri`, `Smt`, `Kumari`) and variant (`Mohd`↔`Mohammad`, `Kr`↔`Kumar`) normalization; IFSC branch & account format validate, DOB matches, and all 4 self-checks pass.
   - 🟡 **AMBER**: Recoverable edge cases such as word-order differences (`KUMAR RAHUL` vs `RAHUL KUMAR`), initials (`R. KUMAR` vs `RAHUL KUMAR`), missing middle names, `S/O` or `W/O` suffixes, minor spelling typos, unverified IFSC branch (`IFSC_BRANCH_NOT_FOUND`), or *"I don't know"* declarations.
   - 🔴 **RED**: High-risk rejection triggers such as mismatched names (`< 0.85` similarity), invalid IFSC/account number, dormant account, non-individual account, or unseeded Aadhaar.
6. **Fix Steps, Voice, Instant Re-Check & Bank Letter**: Powered by **Amazon Bedrock** (with deterministic knowledge-base template fallback), **Amazon Translate**, and **Amazon Polly**, students receive numbered fix instructions, listen to a Hindi/English audio explanation, share fix steps via **WhatsApp**, jump straight back via **Edit & Re-Check** to verify a correction, and print or copy a formal **Branch Manager Request Letter** complete with verified branch/city details and an **Enclosures Checklist**.

---

## Honest Scope & Transparency

DBT Ready does **not** directly query live NPCI mapper or PFMS servers (which are restricted to banks and government portals). Instead, it catches document and eligibility issues before application lock-in and guides students to official free verification tools:
- **UIDAI Bank Seeding Status:** `myaadhaar.uidai.gov.in`
- **NPCI BASE Tool:** `scholarships.gov.in/student-announcements`
- **USSD Code:** Dial `*99*99*1#` from the registered mobile number
- **PFMS Payment Status:** `pfms.nic.in` (*Know Your Payments*)

---

## Impact

- **Prevents rejections before lock-in:** Catches name, IFSC, DOB, dormancy, and seeding gaps *before* NSP/PFMS submission, where corrections are often disallowed.
- **Eliminates wasted branch visits:** Students walk into their bank branch once—armed with the exact issue code and a ready-to-submit Branch Manager letter.
- **Accessible by design:** Mobile-first UI in English and conversational Hindi, with voice playback (`Amazon Polly` + Web Speech API fallback) for low-literacy or visually fatigued users.
- **Privacy-first:** No Aadhaar numbers stored, no PII logged to CloudWatch, no document images retained (immediate deletion + 1-day S3 lifecycle failsafe).

---

## What's Next

- **College Batch CSV Pre-Check (Preview Built!)**: Already included as a stretch tab (`POST /api/batch-check`) so college scholarship offices can scan student CSVs in bulk and download flagged rows before portal submission.
- **More Regional Indian Languages**: Expanding from English and Hindi to Marathi, Tamil, Telugu, and Bengali using Amazon Translate and Polly.
- **Institutional / Portal Integration**: Partnering with college welfare cells and state portals for pre-submission API checks (pending official NSP/PFMS API availability).
