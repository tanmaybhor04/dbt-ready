"""
Curated Government Scholarship Catalog & Eligibility Matcher for DBT Ready.

Helps students who have verified their Aadhaar, Bank Passbook, and optional
supporting certificates discover suitable scholarship schemes and check whether
all required documents are DBT-ready before applying on official portals.

Note: Criteria are indicative summaries of public scheme guidelines; students
should verify current academic-year windows on the respective official portal.
"""

from typing import Any, Dict, List, Optional

from .validators import parse_annual_income

SCHOLARSHIP_CATALOG: List[Dict[str, Any]] = [
    {
        "id": "nsp-csss",
        "name_en": "PM-USP Central Sector Scheme of Scholarship (CSSS)",
        "name_hi": "प्रधानमंत्री-USP केंद्रीय क्षेत्र छात्रवृत्ति योजना (CSSS)",
        "provider_en": "Department of Higher Education (NSP)",
        "provider_hi": "उच्च शिक्षा विभाग (NSP पोर्टल)",
        "categories": ["General", "EWS", "OBC", "SC", "ST"],
        "education_levels": ["ug", "pg"],
        "gender": "all",
        "states": ["All India"],
        "max_income_inr": 450000,
        "amount_en": "₹12,000/yr (UG first 3 yrs) to ₹20,000/yr (4th/5th yr & PG)",
        "amount_hi": "₹12,000/वर्ष (UG प्रथम 3 वर्ष) से ₹20,000/वर्ष (4/5वें वर्ष व PG)",
        "eligibility_en": "Top 20th percentile in Class 12 Board exams; regular full-time degree students.",
        "eligibility_hi": "12वीं बोर्ड परीक्षा में शीर्ष 20 पर्सेंटाइल; नियमित पूर्णकालिक डिग्री छात्र।",
        "required_docs": ["aadhaar_bank", "income", "bonafide"],
        "portal_name": "National Scholarship Portal (NSP)",
        "portal_url": "https://scholarships.gov.in/",
        "tags": ["central", "merit", "ug", "pg", "nsp"],
    },
    {
        "id": "aicte-pragati",
        "name_en": "AICTE Pragati Scholarship for Girl Students",
        "name_hi": "छात्राओं के लिए AICTE प्रगति छात्रवृत्ति योजना",
        "provider_en": "AICTE (via NSP)",
        "provider_hi": "AICTE (NSP के माध्यम से)",
        "categories": ["General", "EWS", "OBC", "SC", "ST"],
        "education_levels": ["diploma", "ug"],
        "gender": "female",
        "states": ["All India"],
        "max_income_inr": 800000,
        "amount_en": "₹50,000 per annum (up to 2 girls per family)",
        "amount_hi": "₹50,000 प्रति वर्ष (प्रति परिवार अधिकतम 2 छात्राएं)",
        "eligibility_en": "Girl students admitted to 1st year of AICTE-approved technical Diploma/Degree.",
        "eligibility_hi": "AICTE-अनुमोदित तकनीकी डिप्लोमा/डिग्री के प्रथम वर्ष में प्रवेशित छात्राएं।",
        "required_docs": ["aadhaar_bank", "income", "bonafide"],
        "portal_name": "NSP / AICTE Portal",
        "portal_url": "https://scholarships.gov.in/",
        "tags": ["girls", "female", "aicte", "engineering", "diploma", "technical"],
    },
    {
        "id": "aicte-saksham",
        "name_en": "AICTE Saksham Scholarship (Specially Abled Students)",
        "name_hi": "AICTE सक्षम छात्रवृत्ति (दिव्यांग छात्रों हेतु)",
        "provider_en": "AICTE (via NSP)",
        "provider_hi": "AICTE (NSP के माध्यम से)",
        "categories": ["General", "EWS", "OBC", "SC", "ST"],
        "education_levels": ["diploma", "ug"],
        "gender": "all",
        "states": ["All India"],
        "max_income_inr": 800000,
        "amount_en": "₹50,000 per annum towards tuition & incidentals",
        "amount_hi": "₹50,000 प्रति वर्ष (शिक्षण व अन्य व्यय हेतु)",
        "eligibility_en": "Specially abled students (≥40% disability) in AICTE-approved Diploma/Degree courses.",
        "eligibility_hi": "AICTE-अनुमोदित डिप्लोमा/डिग्री में अध्ययनरत दिव्यांग छात्र (≥40% दिव्यांगता)।",
        "required_docs": ["aadhaar_bank", "income", "bonafide", "supporting"],
        "portal_name": "NSP / AICTE Portal",
        "portal_url": "https://scholarships.gov.in/",
        "tags": ["pwd", "disability", "aicte", "engineering", "diploma"],
    },
    {
        "id": "post-matric-sc",
        "name_en": "Post-Matric Scholarship for SC Students",
        "name_hi": "अनुसूचित जाति (SC) पोस्ट-मैट्रिक छात्रवृत्ति योजना",
        "provider_en": "Ministry of Social Justice & Empowerment",
        "provider_hi": "सामाजिक न्याय और अधिकारिता मंत्रालय",
        "categories": ["SC"],
        "education_levels": ["school", "diploma", "ug", "pg"],
        "gender": "all",
        "states": ["All India"],
        "max_income_inr": 250000,
        "amount_en": "Compulsory non-refundable fees + Academic allowance via Aadhaar DBT",
        "amount_hi": "अनिवार्य गैर-वापसी शुल्क + आधार DBT द्वारा शैक्षणिक भत्ता",
        "eligibility_en": "SC students studying post-Class 10 (11th, ITI, Diploma, UG, PG); family income ≤ ₹2.5L.",
        "eligibility_hi": "कक्षा 10 के बाद अध्ययनरत SC छात्र (11वीं, ITI, डिप्लोमा, UG, PG); आय ≤ ₹2.5 लाख।",
        "required_docs": ["aadhaar_bank", "income", "supporting", "bonafide"],
        "portal_name": "NSP / State DBT Portals",
        "portal_url": "https://scholarships.gov.in/",
        "tags": ["sc", "post-matric", "dbt", "social justice", "college"],
    },
    {
        "id": "post-matric-st",
        "name_en": "Post-Matric Scholarship for ST Students",
        "name_hi": "अनुसूचित जनजाति (ST) पोस्ट-मैट्रिक छात्रवृत्ति योजना",
        "provider_en": "Ministry of Tribal Affairs",
        "provider_hi": "जनजातीय कार्य मंत्रालय",
        "categories": ["ST"],
        "education_levels": ["school", "diploma", "ug", "pg"],
        "gender": "all",
        "states": ["All India"],
        "max_income_inr": 250000,
        "amount_en": "Full approved tuition fee reimbursement + monthly maintenance allowance",
        "amount_hi": "स्वीकृत शिक्षण शुल्क की प्रतिपूर्ति + मासिक निर्वाह भत्ता",
        "eligibility_en": "ST students in Class 11 through PhD with valid Caste & Income certificates.",
        "eligibility_hi": "कक्षा 11 से पीएचडी तक अध्ययनरत ST छात्र (वैध जाति व आय प्रमाण पत्र सहित)।",
        "required_docs": ["aadhaar_bank", "income", "supporting", "bonafide"],
        "portal_name": "NSP / State Tribal Portal",
        "portal_url": "https://scholarships.gov.in/",
        "tags": ["st", "tribal", "post-matric", "dbt"],
    },
    {
        "id": "pm-yasasvi-obc-ebc",
        "name_en": "PM-YASASVI Post-Matric Scholarship (OBC / EBC / DNT)",
        "name_hi": "PM-YASASVI पोस्ट-मैट्रिक छात्रवृत्ति (OBC / EBC / DNT)",
        "provider_en": "Ministry of Social Justice & Empowerment",
        "provider_hi": "सामाजिक न्याय और अधिकारिता मंत्रालय",
        "categories": ["OBC", "EWS"],
        "education_levels": ["school", "diploma", "ug", "pg"],
        "gender": "all",
        "states": ["All India"],
        "max_income_inr": 250000,
        "amount_en": "Academic allowance ₹5,000–₹20,000/yr + eligible fee support",
        "amount_hi": "₹5,000–₹20,000/वर्ष शैक्षणिक भत्ता + पात्र शुल्क सहायता",
        "eligibility_en": "OBC, Economically Backward Class (EBC) & DNT post-matric students (income ≤ ₹2.5L).",
        "eligibility_hi": "OBC, आर्थिक रूप से पिछड़ा वर्ग (EBC) एवं DNT छात्र (पारिवारिक आय ≤ ₹2.5 लाख)।",
        "required_docs": ["aadhaar_bank", "income", "supporting", "bonafide"],
        "portal_name": "NSP / State Portals",
        "portal_url": "https://scholarships.gov.in/",
        "tags": ["obc", "ebc", "ews", "yasasvi", "post-matric"],
    },
    {
        "id": "nsp-mcm-minority",
        "name_en": "Merit-cum-Means Scholarship (Technical & Professional)",
        "name_hi": "मेधा-सह-साधन छात्रवृत्ति (तकनीकी व व्यावसायिक पाठ्यक्रम)",
        "provider_en": "Ministry of Minority Affairs (via NSP)",
        "provider_hi": "अल्पसंख्यक कार्य मंत्रालय (NSP पोर्टल)",
        "categories": ["Minority"],
        "education_levels": ["ug", "pg"],
        "gender": "all",
        "states": ["All India"],
        "max_income_inr": 250000,
        "amount_en": "Up to ₹20,000/yr course fee + maintenance allowance via PFMS/DBT",
        "amount_hi": "₹20,000/वर्ष तक पाठ्यक्रम शुल्क + PFMS/DBT निर्वाह भत्ता",
        "eligibility_en": "Notified minority students in technical/professional UG/PG courses with ≥50% marks.",
        "eligibility_hi": "तकनीकी/व्यावसायिक UG/PG में ≥50% अंकों वाले अल्पसंख्यक समुदाय के छात्र।",
        "required_docs": ["aadhaar_bank", "income", "supporting", "bonafide"],
        "portal_name": "National Scholarship Portal (NSP)",
        "portal_url": "https://scholarships.gov.in/",
        "tags": ["minority", "merit cum means", "professional", "engineering", "medical"],
    },
    {
        "id": "nmms-school",
        "name_en": "National Means-cum-Merit Scholarship (NMMS)",
        "name_hi": "राष्ट्रीय आय एवं योग्यता आधारित छात्रवृत्ति (NMMS)",
        "provider_en": "Department of School Education & Literacy",
        "provider_hi": "स्कूल शिक्षा और साक्षरता विभाग",
        "categories": ["General", "EWS", "OBC", "SC", "ST"],
        "education_levels": ["school"],
        "gender": "all",
        "states": ["All India"],
        "max_income_inr": 350000,
        "amount_en": "₹12,000 per annum (₹1,000/month) for Classes 9 to 12",
        "amount_hi": "कक्षा 9 से 12 तक ₹12,000 प्रति वर्ष (₹1,000/माह)",
        "eligibility_en": "Students studying in Govt/aided schools passing state NMMS exam in Class 8.",
        "eligibility_hi": "सरकारी/सहायता प्राप्त विद्यालय में कक्षा 8 NMMS परीक्षा उत्तीर्ण छात्र।",
        "required_docs": ["aadhaar_bank", "income", "bonafide"],
        "portal_name": "National Scholarship Portal (NSP)",
        "portal_url": "https://scholarships.gov.in/",
        "tags": ["school", "nmms", "class 9", "class 10", "class 12"],
    },
    {
        "id": "mahadbt-rajarshi-ebc",
        "name_en": "Rajarshi Chhatrapati Shahu Maharaj Shikshan Shulkh (MahaDBT EBC)",
        "name_hi": "राजर्षि छत्रपति शाहू महाराज शिक्षण शुल्क योजना (MahaDBT)",
        "provider_en": "Government of Maharashtra (MahaDBT)",
        "provider_hi": "महाराष्ट्र शासन (MahaDBT पोर्टल)",
        "categories": ["General", "EWS"],
        "education_levels": ["diploma", "ug", "pg"],
        "gender": "all",
        "states": ["Maharashtra"],
        "max_income_inr": 800000,
        "amount_en": "50% to 100% tuition & exam fee reimbursement (DBT linked)",
        "amount_hi": "50% से 100% शिक्षण एवं परीक्षा शुल्क प्रतिपूर्ति (DBT लिंक)",
        "eligibility_en": "Maharashtra domicile students in CAP-round UG/PG/Diploma (family income ≤ ₹8L).",
        "eligibility_hi": "CAP राउंड से प्रवेशित महाराष्ट्र निवासी छात्र (पारिवारिक आय ≤ ₹8 लाख)।",
        "required_docs": ["aadhaar_bank", "income", "supporting", "bonafide"],
        "portal_name": "MahaDBT Portal",
        "portal_url": "https://mahadbt.maharashtra.gov.in/",
        "tags": ["maharashtra", "mahadbt", "ebc", "tuition", "general", "engineering"],
    },
    {
        "id": "mahadbt-obc-postmatric",
        "name_en": "MahaDBT Post-Matric Scholarship to OBC / VJNT / SBC Students",
        "name_hi": "MahaDBT OBC / VJNT / SBC पोस्ट-मैट्रिक छात्रवृत्ति",
        "provider_en": "Government of Maharashtra (MahaDBT)",
        "provider_hi": "महाराष्ट्र शासन (MahaDBT पोर्टल)",
        "categories": ["OBC"],
        "education_levels": ["diploma", "ug", "pg"],
        "gender": "all",
        "states": ["Maharashtra"],
        "max_income_inr": 150000,
        "amount_en": "Tuition fee waiver + maintenance allowance credited via NPCI Aadhaar DBT",
        "amount_hi": "ट्यूशन फीस माफी + NPCI आधार DBT द्वारा निर्वाह भत्ता",
        "eligibility_en": "Maharashtra domicile OBC/VJNT/SBC students with Non-Creamy Layer & NPCI seeded account.",
        "eligibility_hi": "महाराष्ट्र निवासी OBC/VJNT/SBC छात्र (नॉन-क्रीमी लेयर व NPCI सीडेड खाता अनिवार्य)।",
        "required_docs": ["aadhaar_bank", "income", "supporting", "bonafide"],
        "portal_name": "MahaDBT Portal",
        "portal_url": "https://mahadbt.maharashtra.gov.in/",
        "tags": ["maharashtra", "mahadbt", "obc", "vjnt", "ncl", "npci"],
    },
]


def _normalize_filter(value: Optional[str]) -> str:
    return (value or "").strip().lower()


def search_scholarships(payload: Dict[str, Any]) -> Dict[str, Any]:
    """
    Filter curated scholarship schemes by search query, category, education level,
    annual family income, gender, and state, while computing document readiness tags.
    """
    query = _normalize_filter(payload.get("query"))
    category = str(payload.get("category") or "all").strip()
    education = _normalize_filter(payload.get("education") or "all")
    gender = _normalize_filter(payload.get("gender") or "all")
    state = str(payload.get("state") or "all").strip()
    income_val = parse_annual_income(payload.get("annual_income"))

    dbt_status = _normalize_filter(payload.get("dbt_status")) or "unchecked"
    verified_docs = payload.get("verified_docs") or {}

    matched: List[Dict[str, Any]] = []
    for scheme in SCHOLARSHIP_CATALOG:
        # Category filter
        if category.lower() not in ("", "all"):
            scheme_cats = {c.lower() for c in scheme["categories"]}
            if category.lower() not in scheme_cats:
                continue

        # Education level filter
        if education not in ("", "all"):
            if education not in scheme["education_levels"]:
                continue

        # Gender filter (if user selects 'male', exclude 'female'-only schemes)
        if gender == "male" and scheme["gender"] == "female":
            continue

        # State filter
        if state.lower() not in ("", "all", "all india"):
            scheme_states = {s.lower() for s in scheme["states"]}
            if "all india" not in scheme_states and state.lower() not in scheme_states:
                continue

        # Annual family income filter
        if income_val is not None and income_val > 0:
            if income_val > int(scheme["max_income_inr"]):
                continue

        # Keyword search across name, provider, eligibility, tags, portal
        if query:
            haystack = " ".join([
                scheme["name_en"],
                scheme["name_hi"],
                scheme["provider_en"],
                scheme["eligibility_en"],
                scheme["portal_name"],
                " ".join(scheme["states"]),
                " ".join(scheme["categories"]),
                " ".join(scheme["tags"]),
            ]).lower()
            if not all(term in haystack for term in query.split()):
                continue

        doc_statuses: Dict[str, str] = {}
        for doc_key in scheme["required_docs"]:
            if doc_key == "aadhaar_bank":
                doc_statuses[doc_key] = (
                    "verified"
                    if dbt_status == "green"
                    else "warning"
                    if dbt_status in ("amber", "red")
                    else "pending"
                )
            else:
                st = _normalize_filter(verified_docs.get(doc_key))
                doc_statuses[doc_key] = (
                    "verified"
                    if st == "green"
                    else "warning"
                    if st in ("amber", "red")
                    else "pending"
                )

        matched.append({
            **scheme,
            "doc_statuses": doc_statuses,
        })

    return {
        "total_catalog": len(SCHOLARSHIP_CATALOG),
        "matched_count": len(matched),
        "dbt_status": dbt_status,
        "schemes": matched,
    }
