"""
Rejection reasons knowledge base for DBT (Direct Benefit Transfer) payments.

Contains 10 common rejection reasons with:
- Code identifier
- Title in English and Hindi
- Description in English and Hindi
- Fix steps in English and Hindi
"""

REJECTION_REASONS = {
    "NAME_MISMATCH": {
        "code": "NAME_MISMATCH",
        "title_en": "Name Mismatch",
        "title_hi": "नाम मेल नहीं खाता",
        "description_en": (
            "The name on your Aadhaar card does not match the name on your "
            "bank account. The government payment system requires an exact or "
            "near-exact match for the transfer to succeed."
        ),
        "description_hi": (
            "आपके आधार कार्ड पर नाम आपके बैंक खाते के नाम से मेल नहीं खाता। "
            "सरकारी भुगतान प्रणाली के लिए ट्रांसफर सफल होने के लिए सटीक या "
            "लगभग सटीक मिलान आवश्यक है।"
        ),
        "fix_steps_en": [
            "Visit your bank branch with your Aadhaar card.",
            "Request a name correction form (or update your Aadhaar name to match the bank name).",
            "Submit the form along with supporting documents (Aadhaar, PAN, etc.).",
            "Wait 5-7 working days for the update to reflect.",
            "Alternatively, update your Aadhaar name online at uidai.gov.in.",
        ],
        "fix_steps_hi": [
            "अपने आधार कार्ड के साथ बैंक शाखा में जाएं।",
            "नाम सुधार फॉर्म के लिए अनुरोध करें (या बैंक के नाम से मिलान करने के लिए आधार नाम अपडेट करें)।",
            "सहायक दस्तावेजों (आधार, पैन, आदि) के साथ फॉर्म जमा करें।",
            "अपडेट दिखने के लिए 5-7 कार्य दिवसों तक प्रतीक्षा करें।",
            "वैकल्पिक रूप से, uidai.gov.in पर ऑनलाइन आधार नाम अपडेट करें।",
        ],
    },
    "IFSC_INVALID": {
        "code": "IFSC_INVALID",
        "title_en": "Invalid IFSC Code",
        "title_hi": "अमान्य IFSC कोड",
        "description_en": (
            "The IFSC code provided does not follow the standard format or "
            "does not correspond to a valid bank branch."
        ),
        "description_hi": (
            "प्रदान किया गया IFSC कोड मानक प्रारूप का पालन नहीं करता या "
            "किसी वैध बैंक शाखा से मेल नहीं खाता।"
        ),
        "fix_steps_en": [
            "Check the IFSC code on your bank passbook or cheque book.",
            "Verify it is 11 characters: 4 letters + 0 + 6 alphanumeric.",
            "You can also look up your branch IFSC at your bank's website or RBI's website.",
            "If your branch has merged, contact your bank to get the new IFSC code.",
        ],
        "fix_steps_hi": [
            "अपनी बैंक पासबुक या चेकबुक पर IFSC कोड जांचें।",
            "सत्यापित करें कि यह 11 अक्षर है: 4 अक्षर + 0 + 6 अल्फ़ान्यूमेरिक।",
            "आप अपने बैंक की वेबसाइट या RBI की वेबसाइट पर भी शाखा IFSC देख सकते हैं।",
            "यदि आपकी शाखा का विलय हो गया है, तो नया IFSC कोड प्राप्त करने के लिए बैंक से संपर्क करें।",
        ],
    },
    "ACCOUNT_INACTIVE": {
        "code": "ACCOUNT_INACTIVE",
        "title_en": "Bank Account Inactive",
        "title_hi": "बैंक खाता निष्क्रिय",
        "description_en": (
            "Your bank account appears to be inactive or dormant. Accounts "
            "with no transactions for 12+ months may be marked inactive by "
            "the bank, causing DBT payments to fail."
        ),
        "description_hi": (
            "आपका बैंक खाता निष्क्रिय या निष्क्रिय प्रतीत होता है। 12+ महीनों "
            "तक कोई लेनदेन नहीं होने वाले खातों को बैंक द्वारा निष्क्रिय चिह्नित "
            "किया जा सकता है, जिससे DBT भुगतान विफल हो सकता है।"
        ),
        "fix_steps_en": [
            "Visit your bank branch with your passbook and ID proof.",
            "Request to reactivate your account.",
            "Make a small deposit or withdrawal to activate it.",
            "Ask the bank to confirm the account is now active.",
            "Wait 1-2 working days before retrying the DBT transfer.",
        ],
        "fix_steps_hi": [
            "अपनी पासबुक और पहचान प्रमाण के साथ बैंक शाखा में जाएं।",
            "अपना खाता पुनः सक्रिय करने का अनुरोध करें।",
            "इसे सक्रिय करने के लिए एक छोटी जमा या निकासी करें।",
            "बैंक से पुष्टि करें कि खाता अब सक्रिय है।",
            "DBT ट्रांसफर पुनः प्रयास करने से पहले 1-2 कार्य दिवस प्रतीक्षा करें।",
        ],
    },
    "AADHAAR_NOT_SEEDED": {
        "code": "AADHAAR_NOT_SEEDED",
        "title_en": "Aadhaar Not Seeded with Bank",
        "title_hi": "आधार बैंक से लिंक नहीं",
        "description_en": (
            "Your Aadhaar number is not linked (seeded) with your bank account. "
            "DBT payments require Aadhaar to be linked to the bank account for "
            "the transfer to reach you."
        ),
        "description_hi": (
            "आपका आधार नंबर आपके बैंक खाते से लिंक (सीड) नहीं है। DBT भुगतान "
            "के लिए ट्रांसफर आप तक पहुंचने के लिए आधार को बैंक खाते से लिंक "
            "करना आवश्यक है।"
        ),
        "fix_steps_en": [
            "Visit your bank branch with your Aadhaar card and passbook.",
            "Fill the Aadhaar seeding form available at the bank.",
            "Submit the form; the bank will link your Aadhaar to your account.",
            "You can also seed Aadhaar via your bank's internet/mobile banking.",
            "Wait 2-3 working days for the seeding to reflect in NPCI mapper.",
        ],
        "fix_steps_hi": [
            "अपने आधार कार्ड और पासबुक के साथ बैंक शाखा में जाएं।",
            "बैंक में उपलब्ध आधार सीडिंग फॉर्म भरें।",
            "फॉर्म जमा करें; बैंक आपके आधार को खाते से लिंक करेगा।",
            "आप बैंक की इंटरनेट/मोबाइल बैंकिंग के माध्यम से भी आधार सीड कर सकते हैं।",
            "NPCI मैपर में सीडिंग दिखने के लिए 2-3 कार्य दिवस प्रतीक्षा करें।",
        ],
    },
    "NPCI_NOT_MAPPED": {
        "code": "NPCI_NOT_MAPPED",
        "title_en": "NPCI Mapper Not Updated",
        "title_hi": "NPCI मैपर अपडेट नहीं",
        "description_en": (
            "Your Aadhaar is linked to your bank, but the NPCI (National "
            "Payments Corporation of India) mapper has not been updated. The "
            "mapper is a central directory that routes DBT payments."
        ),
        "description_hi": (
            "आपका आधार बैंक से लिंक है, लेकिन NPCI (भारतीय राष्ट्रीय भुगतान "
            "निगम) मैपर अपडेट नहीं हुआ है। मैपर एक केंद्रीय निर्देशिका है जो "
            "DBT भुगतान को रूट करती है।"
        ),
        "fix_steps_en": [
            "Visit your bank branch and ask them to update the NPCI mapper.",
            "Alternatively, dial *99*99*1# from your registered mobile to check mapper status.",
            "If mapped to a different bank, visit that bank and de-link, then re-link with desired bank.",
            "Wait 3-5 working days for the NPCI mapper to update.",
        ],
        "fix_steps_hi": [
            "बैंक शाखा में जाएं और NPCI मैपर अपडेट करने के लिए कहें।",
            "वैकल्पिक रूप से, मैपर स्थिति जांचने के लिए पंजीकृत मोबाइल से *99*99*1# डायल करें।",
            "यदि किसी अन्य बैंक से मैप है, तो उस बैंक जाकर डी-लिंक करें, फिर वांछित बैंक से पुनः लिंक करें।",
            "NPCI मैपर अपडेट होने के लिए 3-5 कार्य दिवस प्रतीक्षा करें।",
        ],
    },
    "ACCOUNT_NOT_OWN_NAME": {
        "code": "ACCOUNT_NOT_OWN_NAME",
        "title_en": "Account Not in Own Name",
        "title_hi": "खाता अपने नाम पर नहीं",
        "description_en": (
            "The bank account provided is not in your own name (it may be a "
            "joint account or someone else's account). DBT payments require "
            "the account to be in the beneficiary's own name."
        ),
        "description_hi": (
            "प्रदान किया गया बैंक खाता आपके अपने नाम पर नहीं है (यह संयुक्त "
            "खाता या किसी और का खाता हो सकता है)। DBT भुगतान के लिए खाता "
            "लाभार्थी के अपने नाम पर होना आवश्यक है।"
        ),
        "fix_steps_en": [
            "Open a new individual savings account in your own name.",
            "Seed your Aadhaar with the new account.",
            "Update the new account details in the scholarship/DBT portal.",
            "If it's a joint account, ensure your name is the primary (first) holder.",
        ],
        "fix_steps_hi": [
            "अपने नाम पर एक नया व्यक्तिगत बचत खाता खोलें।",
            "नए खाते में आधार सीड करें।",
            "छात्रवृत्ति/DBT पोर्टल में नए खाते का विवरण अपडेट करें।",
            "यदि यह संयुक्त खाता है, तो सुनिश्चित करें कि आपका नाम प्राथमिक (पहला) धारक है।",
        ],
    },
    "MOBILE_NOT_LINKED": {
        "code": "MOBILE_NOT_LINKED",
        "title_en": "Mobile Number Not Linked",
        "title_hi": "मोबाइल नंबर लिंक नहीं",
        "description_en": (
            "Your mobile number is not linked to your bank account. Some "
            "DBT schemes require a mobile number for OTP verification and "
            "transaction notifications."
        ),
        "description_hi": (
            "आपका मोबाइल नंबर बैंक खाते से लिंक नहीं है। कुछ DBT योजनाओं "
            "के लिए OTP सत्यापन और लेनदेन सूचनाओं के लिए मोबाइल नंबर "
            "आवश्यक है।"
        ),
        "fix_steps_en": [
            "Visit your bank branch with your Aadhaar and passbook.",
            "Request to link/update your mobile number.",
            "Some banks allow mobile linking via ATM or internet banking.",
            "Wait 1-2 working days for the mobile number to be linked.",
        ],
        "fix_steps_hi": [
            "अपने आधार और पासबुक के साथ बैंक शाखा में जाएं।",
            "अपना मोबाइल नंबर लिंक/अपडेट करने का अनुरोध करें।",
            "कुछ बैंक ATM या इंटरनेट बैंकिंग के माध्यम से मोबाइल लिंकिंग की अनुमति देते हैं।",
            "मोबाइल नंबर लिंक होने के लिए 1-2 कार्य दिवस प्रतीक्षा करें।",
        ],
    },
    "DOB_MISMATCH": {
        "code": "DOB_MISMATCH",
        "title_en": "Date of Birth Mismatch",
        "title_hi": "जन्म तिथि मेल नहीं खाती",
        "description_en": (
            "The date of birth on your Aadhaar card does not match the date "
            "of birth in your bank records. This discrepancy can cause "
            "verification failures."
        ),
        "description_hi": (
            "आपके आधार कार्ड पर जन्म तिथि आपके बैंक रिकॉर्ड की जन्म "
            "तिथि से मेल नहीं खाती। यह विसंगति सत्यापन विफलता का कारण "
            "बन सकती है।"
        ),
        "fix_steps_en": [
            "Check which document (Aadhaar or bank) has the correct DOB.",
            "To correct Aadhaar DOB: visit uidai.gov.in or an Aadhaar centre with proof.",
            "To correct bank DOB: visit your branch with Aadhaar and birth certificate.",
            "Submit the correction form with supporting documents.",
            "Wait 5-10 working days for the correction to process.",
        ],
        "fix_steps_hi": [
            "जांचें कि किस दस्तावेज़ (आधार या बैंक) में सही DOB है।",
            "आधार DOB सुधारने के लिए: uidai.gov.in या प्रमाण के साथ आधार केंद्र जाएं।",
            "बैंक DOB सुधारने के लिए: आधार और जन्म प्रमाण पत्र के साथ शाखा जाएं।",
            "सहायक दस्तावेज़ों के साथ सुधार फॉर्म जमा करें।",
            "सुधार प्रक्रिया के लिए 5-10 कार्य दिवस प्रतीक्षा करें।",
        ],
    },
    "ACCOUNT_NUMBER_INVALID": {
        "code": "ACCOUNT_NUMBER_INVALID",
        "title_en": "Invalid Account Number",
        "title_hi": "अमान्य खाता संख्या",
        "description_en": (
            "The bank account number provided does not appear to be valid. "
            "Indian bank account numbers are typically 9 to 18 digits long "
            "and contain only numbers."
        ),
        "description_hi": (
            "प्रदान की गई बैंक खाता संख्या वैध नहीं लगती। भारतीय बैंक "
            "खाता संख्या आमतौर पर 9 से 18 अंकों की होती है और केवल "
            "संख्याएं होती हैं।"
        ),
        "fix_steps_en": [
            "Double-check your account number from your passbook or cheque book.",
            "Ensure you are entering only digits (no spaces or dashes).",
            "Indian bank accounts are typically 9-18 digits long.",
            "Contact your bank if you are unsure about your account number.",
        ],
        "fix_steps_hi": [
            "अपनी पासबुक या चेकबुक से खाता संख्या दोबारा जांचें।",
            "सुनिश्चित करें कि आप केवल अंक दर्ज कर रहे हैं (कोई स्पेस या डैश नहीं)।",
            "भारतीय बैंक खाते आमतौर पर 9-18 अंकों के होते हैं।",
            "यदि आप खाता संख्या के बारे में अनिश्चित हैं तो बैंक से संपर्क करें।",
        ],
    },
    "BANK_BRANCH_MISMATCH": {
        "code": "BANK_BRANCH_MISMATCH",
        "title_en": "Bank Branch Mismatch",
        "title_hi": "बैंक शाखा मेल नहीं खाती",
        "description_en": (
            "The IFSC code does not match the branch where your account was "
            "opened or currently maintained. This can happen when branches "
            "merge or when incorrect IFSC is provided."
        ),
        "description_hi": (
            "IFSC कोड उस शाखा से मेल नहीं खाता जहां आपका खाता खोला गया "
            "था या वर्तमान में रखा गया है। यह तब हो सकता है जब शाखाओं का "
            "विलय हो या गलत IFSC प्रदान किया गया हो।"
        ),
        "fix_steps_en": [
            "Get the latest IFSC code from your bank passbook or the bank's website.",
            "If your branch has merged, the IFSC may have changed — confirm with your bank.",
            "Update the correct IFSC code in the scholarship/DBT portal.",
            "You can also verify IFSC at https://ifsc.bankifsccode.com/.",
        ],
        "fix_steps_hi": [
            "अपनी बैंक पासबुक या बैंक की वेबसाइट से नवीनतम IFSC कोड प्राप्त करें।",
            "यदि आपकी शाखा का विलय हो गया है, तो IFSC बदल सकता है — बैंक से पुष्टि करें।",
            "छात्रवृत्ति/DBT पोर्टल में सही IFSC कोड अपडेट करें।",
            "आप https://ifsc.bankifsccode.com/ पर भी IFSC सत्यापित कर सकते हैं।",
        ],
    },
    "INCOME_CERT_EXPIRED": {
        "code": "INCOME_CERT_EXPIRED",
        "title_en": "Income Certificate Expired or Invalid Date",
        "title_hi": "आय प्रमाण पत्र की वैधता समाप्त या अमान्य तिथि",
        "description_en": (
            "Scholarship portals generally require an Income Certificate issued within the "
            "last 12 months (or current financial year) by a Tehsildar/Competent Authority. "
            "Uploading an older certificate is a common reason applications get returned or rejected."
        ),
        "description_hi": (
            "छात्रवृत्ति पोर्टल आमतौर पर पिछले 12 महीनों (या चालू वित्तीय वर्ष) के भीतर "
            "तहसीलदार/सक्षम अधिकारी द्वारा जारी आय प्रमाण पत्र मांगते हैं। पुराना प्रमाण पत्र "
            "अपलोड करने पर आवेदन अस्वीकार हो सकता है।"
        ),
        "fix_steps_en": [
            "Check the Issue Date printed on your Income Certificate (typically valid for 1 year / 365 days).",
            "If older than 12 months, apply for a fresh Income Certificate via your State e-District / MahaOnline portal or Tehsildar office.",
            "Ensure the certificate carries a valid Barcode / Certificate ID for online verification.",
        ],
        "fix_steps_hi": [
            "अपने आय प्रमाण पत्र पर जारी होने की तिथि जांचें (यह आमतौर पर 1 वर्ष / 365 दिन के लिए मान्य होता है)।",
            "यदि यह 12 महीने से पुराना है, तो राज्य e-District / MahaOnline पोर्टल या तहसील कार्यालय से नया आय प्रमाण पत्र बनवाएं।",
            "सुनिश्चित करें कि प्रमाण पत्र पर ऑनलाइन सत्यापन के लिए स्पष्ट प्रमाण पत्र क्रमांक / बारकोड अंकित है।",
        ],
    },
    "INCOME_NAME_MISMATCH": {
        "code": "INCOME_NAME_MISMATCH",
        "title_en": "Name Mismatch on Income Certificate",
        "title_hi": "आय प्रमाण पत्र में नाम मेल नहीं खाता",
        "description_en": (
            "The student/holder name on your Income Certificate does not match your Aadhaar card name. "
            "Scholarship verification officers frequently flag discrepancies across supporting documents."
        ),
        "description_hi": (
            "आपके आय प्रमाण पत्र पर दर्ज नाम आपके आधार कार्ड के नाम से मेल नहीं खाता। "
            "सत्यापन अधिकारी अक्सर दस्तावेजों के बीच नाम के अंतर पर आवेदन रोक देते हैं।"
        ),
        "fix_steps_en": [
            "Compare the spelling and surname order on your Income Certificate against your Aadhaar card.",
            "If issued in a parent's name, confirm your portal allows parent-name income certificates for minor/dependent students; otherwise get it issued or corrected in your name.",
            "Request a correction on your state e-District portal before submitting your scholarship form.",
        ],
        "fix_steps_hi": [
            "अपने आय प्रमाण पत्र पर नाम की स्पेलिंग और उपनाम का क्रम आधार कार्ड से मिलाएं।",
            "यदि यह माता-पिता के नाम पर है, तो पोर्टल के नियम जांचें; अन्यथा छात्रवृत्ति के लिए अपने नाम पर सही प्रमाण पत्र बनवाएं।",
            "फॉर्म लॉक करने से पहले राज्य e-District पोर्टल पर सुधार के लिए आवेदन करें।",
        ],
    },
    "SUPPORTING_DOC_NAME_MISMATCH": {
        "code": "SUPPORTING_DOC_NAME_MISMATCH",
        "title_en": "Name Mismatch on Caste / Domicile / Bonafide Certificate",
        "title_hi": "जाति / निवास / बोनाफाइड प्रमाण पत्र में नाम अंतर",
        "description_en": (
            "The student name on your supporting Caste, EWS, Domicile, or Bonafide certificate "
            "differs from your Aadhaar card (such as initials, middle name, or spelling differences)."
        ),
        "description_hi": (
            "आपके जाति, EWS, निवास या बोनाफाइड प्रमाण पत्र पर लिखा नाम आधार कार्ड के नाम से "
            "अलग है (जैसे शॉर्ट नाम, मध्य नाम या स्पेलिंग का अंतर)।"
        ),
        "fix_steps_en": [
            "Ensure your Caste, Domicile, and College Bonafide certificates match your Aadhaar card spelling and full surname.",
            "For College Bonafide / Fee Receipt mismatches, ask your college office for a corrected letter matching Aadhaar.",
            "For Caste/Domicile mismatches, obtain an affidavit or correction endorsement from the issuing Tehsildar/Sub-Divisional office.",
        ],
        "fix_steps_hi": [
            "सुनिश्चित करें कि आपके जाति, निवास और कॉलेज बोनाफाइड प्रमाण पत्र पर नाम की स्पेलिंग आधार कार्ड से मेल खाती हो।",
            "बोनाफाइड या फीस रसीद में अंतर होने पर कॉलेज कार्यालय से आधार के अनुसार नया पत्र प्राप्त करें।",
            "जाति/निवास प्रमाण पत्र में अंतर होने पर तहसील कार्यालय से सुधार या हलफनामा करवाएं।",
        ],
    },
}


def get_rejection_reason(code: str) -> dict:
    """
    Look up a rejection reason by its code.

    Args:
        code: The rejection reason code (e.g., 'NAME_MISMATCH').

    Returns:
        Dict with full rejection reason details, or a generic unknown reason.
    """
    return REJECTION_REASONS.get(code, {
        "code": code,
        "title_en": "Unknown Issue",
        "title_hi": "अज्ञात समस्या",
        "description_en": "An unknown issue was detected.",
        "description_hi": "एक अज्ञात समस्या का पता चला।",
        "fix_steps_en": ["Contact your bank or the scholarship helpdesk for assistance."],
        "fix_steps_hi": ["सहायता के लिए अपने बैंक या छात्रवृत्ति हेल्पडेस्क से संपर्क करें।"],
    })


def get_fix_steps(code: str, language: str = "en") -> list:
    """
    Get fix steps for a rejection reason in the specified language.

    Args:
        code: The rejection reason code.
        language: 'en' for English, 'hi' for Hindi. Defaults to English.

    Returns:
        List of fix step strings.
    """
    reason = get_rejection_reason(code)
    key = f"fix_steps_{language}" if language in ("en", "hi") else "fix_steps_en"
    return reason.get(key, reason.get("fix_steps_en", []))


def get_all_codes() -> list:
    """Return a list of all rejection reason codes."""
    return list(REJECTION_REASONS.keys())
