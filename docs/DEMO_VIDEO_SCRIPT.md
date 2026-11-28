# DBT Ready — 3-Minute Demo Video Script (Section 10 Outline)

**Target Duration:** Under 3 minutes (`0:00 – 3:00`)  
**Format:** Screen recording (mobile viewport `375px` or phone mirror) + 1 clean architecture slide + clear English narration (with Hindi audio snippet played live).  
**Submission Rule:** Upload final MP4 to the single shared Google Drive folder (`Anyone with the link can view`).

---

## 0:00 – 0:25 | Hook: A Student's Story
**Visuals:**
- Show a quick title card (`DBT Ready — Find the reason your scholarship will fail, before it fails`) followed by a relatable NSP/PFMS "Payment Failed / Rejected" status mock graphic.

**Narration:**
> "Imagine you're a first-year college student whose government scholarship was finally approved. You're waiting for the fee money—but weeks pass, and the portal simply says *'Payment Failed'* with zero explanation. Now you're stuck running between your college scholarship office and your bank branch, losing study days without knowing whether the problem is a spelling mismatch, an inactive account, or an unmapped Aadhaar."

---

## 0:25 – 0:50 | How Common It Is (Verified Facts Only)
**Visuals:**
- Clean slide showing the 4 verified real-world data points with source labels at the bottom.

**Narration:**
> "This isn't a rare edge case—it's a documented systemic bottleneck across India:
> - **scholarships.gov.in** explicitly warns that if a bank account holder's name doesn't match the applicant's name, the application is rejected with *no chance to correct it*.
> - An official **Manipur OBC/SC notice** listed **1,428 students** rejected because their Aadhaar was never enabled or disabled for DBT.
> - A **CAG audit of Odisha** found scholarship coverage dropped due to mandatory Aadhaar linkage issues.
> - And in **October 2026**, **CareerIndia** reported mass NSP payment rejections across Delhi campuses on PFMS.
> That's why we built **DBT Ready**—a 60-second pre-check students run *before* submitting."

---

## 0:50 – 2:10 | Live Demo: RED Fix Flow → Edit & Re-Check to GREEN + Hindi Voice
**Visuals:**
1. **0:50 – 1:05 (Hero, Language & Privacy Notice):** Open the deployed CloudFront HTTPS URL in mobile view showing the **4-Stage DBT Chain** and verified loss statistics strip, click **Try 1-Click Sample Demo** (or **Start Pre-Check**), toggle **English / हिन्दी**, and highlight the **Privacy Notice** + visual **"Mask Your 12-Digit Number"** card guide.
2. **1:05 – 1:25 (Upload, OCR & Live RBI IFSC Lookup):** On **Document Upload**, click the **Red Case** preset (`Sample Dummy Data`), run `/api/extract`, and show **Editable Fields** featuring the live **Name Comparison Preview** and **Verified Bank Branch Card** via `/api/ifsc/{code}`.
3. **1:25 – 1:50 (4 DBT Questions → RED Verdict, Token Diff & Bank Letter):** Answer the 4 toggles and show the **RED Verdict** screen:
   - Point out the animated **Readiness Score Ring**, **4-Stage DBT Stepper**, and **Visual Side-by-Side Name Token Diff** pinpointing exact blockers.
   - Show the **WhatsApp Share** button and click **Generate Bank Letter** to show the formal Branch Manager letter with verified Branch/City/State and **Enclosures Checklist**.
4. **1:50 – 2:10 (Instant `Edit & Re-Check` to GREEN + Hindi Voice Playback):** Click **Edit & Re-Check** (or switch to the **Green Case** with `SBIN0001109`, SBI IIT Powai Branch), re-run to show the **GREEN ✅ Verdict**, toggle language to **हिन्दी**, and click **सुनें / Listen to Explanation** so judges hear **3–5 seconds of clear Hindi voice audio** (Amazon Polly / Web Speech).

**Narration:**
> "Let's test it live on a phone screen. Students pick English or Hindi and see our visual 'Mask Your 12-Digit Number' guide—we never store Aadhaar numbers. Using one-click dummy sample data, Amazon Textract extracts fields while live RBI IFSC lookup verifies the exact branch and city. After four quick questions, DBT Ready shows the 4-stage DBT chain, a color-coded side-by-side Name Token Diff, exact fix steps, WhatsApp sharing, and a formal Branch Manager letter complete with branch address and an enclosures checklist. One tap on **Edit & Re-Check** lets the student verify fixes to **GREEN**—and hear the explanation aloud in Hindi."

---

## 2:10 – 2:35 | Architecture & Privacy-by-Design (1 Slide + In-App Inspector)
**Visuals:**
- Tap the **`AWS • 0 Docs Stored`** header badge inside the app to show the live **AWS Architecture & Privacy Inspector Modal** (or show the 1 clean architecture diagram slide matching `docs/BUILD_SUMMARY.md`).

**Narration:**
> "You can even inspect our architecture live inside the app via the `AWS • 0 Docs Stored` badge. Under the hood, DBT Ready is 100% serverless on AWS in `ap-south-1`: React on **S3 + CloudFront**, routed via **API Gateway** to two **Python 3.12 Lambda** functions. **Textract** runs OCR while our handler strips 12-digit Aadhaar patterns in memory and deletes temp S3 files immediately in `finally`—backed by a 1-day lifecycle rule. Non-VPC Lambda queries the public RBI IFSC directory with offline prefix fallback, while **Bedrock**, **Translate**, and **Polly** power explanations and Hindi audio with template fallback. **DynamoDB** stores only anonymous aggregate counters—zero PII, zero CloudWatch payload logs, protected by a **$10 AWS Budget alert**."

---

## 2:35 – 3:00 | Real Testing Impact, Honest Scope & What's Next
**Visuals:**
- Show the testing table slide (fill in *only real numbers* collected from classmate testing before recording!) + briefly flash the **College Batch CSV (Preview)** tab in the app + Honest Scope pointers (`*99*99*1#`, `myaadhaar.uidai.gov.in`, `pfms.nic.in`).

### Real Testing Log Template *(Fill before recording — never fabricate numbers!)*
| Metric | Real Observed Result |
|--------|----------------------|
| Classmates / peers tested | `[FILL REAL COUNT]` |
| Issues caught before submission | `[FILL REAL COUNT]` |
| Common issue types observed | `[e.g., Initials vs Full Name / Unsure of NPCI seeding]` |
| Average check time | `[FILL REAL OBSERVED TIME]` |

**Narration:**
> "When we tested DBT Ready with `[X]` peers, it caught `[Y]` real mismatches and seeding gaps in seconds. We're transparent about scope too: because live NPCI and PFMS lookups require banking access, we guide students directly to official checks like `*99*99*1#` and the UIDAI portal. And what's next? Helping colleges at scale—which is why we already built this **College Batch CSV Preview**, letting scholarship cells scan hundreds of student rows before portal submission. Thank you!"
