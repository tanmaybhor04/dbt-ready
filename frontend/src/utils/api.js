const API_BASE = import.meta.env.VITE_API_URL || '/api';

const DEFAULT_TIMEOUT_MS = 25000;

export const IFSC_BANK_MAP = {
  SBIN: 'State Bank of India',
  HDFC: 'HDFC Bank',
  ICIC: 'ICICI Bank',
  AXIS: 'Axis Bank',
  UTIB: 'Axis Bank',
  PUNB: 'Punjab National Bank',
  BARB: 'Bank of Baroda',
  CNRB: 'Canara Bank',
  UBIN: 'Union Bank of India',
  BKID: 'Bank of India',
  CBIN: 'Central Bank of India',
  IDIB: 'Indian Bank',
  IOBA: 'Indian Overseas Bank',
  UCBA: 'UCO Bank',
  MAHB: 'Bank of Maharashtra',
  PSIB: 'Punjab & Sind Bank',
  KKBK: 'Kotak Mahindra Bank',
  INDB: 'IndusInd Bank',
  YESB: 'Yes Bank',
  FDRL: 'Federal Bank',
  IDFB: 'IDFC First Bank',
  IBKL: 'IDBI Bank',
  KARB: 'Karnataka Bank',
  KVBL: 'Karur Vysya Bank',
  TMBL: 'Tamilnad Mercantile Bank',
  SIBL: 'South Indian Bank',
  CSBK: 'CSB Bank',
  DCBL: 'DCB Bank',
  RATN: 'RBL Bank',
  JAKA: 'Jammu & Kashmir Bank',
  BDBL: 'Bandhan Bank',
  AUBL: 'AU Small Finance Bank',
  ESFB: 'Equitas Small Finance Bank',
  UJVN: 'Ujjivan Small Finance Bank',
  PYTM: 'Paytm Payments Bank',
  AIRP: 'Airtel Payments Bank',
  IPOS: 'India Post Payments Bank',
  CITI: 'Citibank',
  HSBC: 'HSBC Bank',
  SCBL: 'Standard Chartered Bank',
  DBSS: 'DBS Bank',
  KLGB: 'Kerala Gramin Bank',
  APGB: 'Andhra Pradesh Grameena Vikas Bank',
  BGVB: 'Bangiya Gramin Vikash Bank',
  MAHG: 'Maharashtra Gramin Bank',
  BRKG: 'Baroda Rajasthan Kshetriya Gramin Bank',
  PKGB: 'Prathama UP Gramin Bank',
};

/**
 * Derive human-readable bank name from the first 4 letters of an IFSC code.
 */
export function getBankNameFromIfsc(ifsc) {
  if (!ifsc || typeof ifsc !== 'string') return 'Your Bank';
  const prefix = ifsc.trim().toUpperCase().slice(0, 4);
  return IFSC_BANK_MAP[prefix] || (prefix.length === 4 ? `${prefix} Bank` : 'Your Bank');
}

/**
 * Convert a File, Blob, or data-URL string to a raw base64 string.
 */
export function fileToBase64(input) {
  return new Promise((resolve, reject) => {
    if (!input) {
      resolve('');
      return;
    }
    if (typeof input === 'string') {
      const commaIdx = input.indexOf(',');
      resolve(commaIdx !== -1 ? input.slice(commaIdx + 1) : input);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx !== -1 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(input);
  });
}

/**
 * Internal fetch wrapper with timeout and normalized error types.
 */
async function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      const detail =
        typeof data === 'object' && data !== null
          ? data.detail || data.message || data.error
          : data;
      const err = new Error(detail || `HTTP ${response.status}`);
      err.code = 'SERVER';
      err.status = response.status;
      throw err;
    }

    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Request timed out');
      timeoutErr.code = 'TIMEOUT';
      throw timeoutErr;
    }
    if (err.code === 'SERVER') {
      throw err;
    }
    const networkErr = new Error(err.message || 'Network error');
    networkErr.code = 'NETWORK';
    throw networkErr;
  } finally {
    clearTimeout(timerId);
  }
}

/**
 * Call POST /api/extract with Aadhaar, Bank Passbook, and optional Income/Supporting images.
 */
export async function extractDocuments(
  aadhaarImage,
  bankImage,
  language = 'en',
  samplePreset = '',
  extraDocs = {}
) {
  const [aadhaarBase64, bankBase64, incomeBase64, supportingBase64] =
    await Promise.all([
      fileToBase64(aadhaarImage),
      fileToBase64(bankImage),
      fileToBase64(extraDocs?.incomeImage),
      fileToBase64(extraDocs?.supportingImage),
    ]);

  const body = {
    language,
    aadhaar_image: aadhaarBase64,
    bank_image: bankBase64,
  };
  if (samplePreset) {
    body.sample_preset = samplePreset;
  }
  if (extraDocs?.enabled || incomeBase64 || supportingBase64) {
    body.include_extra_docs = true;
    if (incomeBase64) body.income_image = incomeBase64;
    if (supportingBase64) body.supporting_image = supportingBase64;
    if (extraDocs?.supportingDocType) {
      body.supporting_doc_type = extraDocs.supportingDocType;
    }
  }

  const data = await fetchWithTimeout(`${API_BASE}/extract`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const confidence = data?.confidence || {};
  return {
    aadhaar: {
      name: data?.aadhaar?.name || '',
      dob: data?.aadhaar?.dob || '',
    },
    bank: {
      name: data?.bank?.name || '',
      ifsc: (data?.bank?.ifsc || '').toUpperCase(),
      account_no_last4: data?.bank?.account_no_last4 || '',
      dob: data?.bank?.dob || '',
    },
    income: data?.income || null,
    supporting: data?.supporting || null,
    confidence: {
      aadhaar_name: confidence.aadhaar_name ?? confidence.name ?? 'medium',
      aadhaar_dob: confidence.aadhaar_dob ?? confidence.dob ?? 'medium',
      bank_name: confidence.bank_name ?? 'medium',
      ifsc: confidence.ifsc ?? 'medium',
      account_no_last4: confidence.account_no_last4 ?? confidence.account ?? 'medium',
      income_name: confidence.income_name ?? 'medium',
      income_date: confidence.income_date ?? 'medium',
      supporting_name: confidence.supporting_name ?? 'medium',
    },
  };
}

const UNKNOWN_FIX_STEPS = {
  en: {
    own_name: [
      'Check your passbook first page to confirm only your name is listed as the account holder.',
      'Joint accounts or parent accounts are rejected for individual student scholarships.',
    ],
    active_12m: [
      'Deposit or withdraw at least ₹100 or update your passbook at the bank.',
      'Confirm with the teller that your account status is Active (not Dormant/Inoperative).',
    ],
    aadhaar_seeded: [
      'Dial *99*99# from your Aadhaar-linked mobile or check Bank Seeding Status on myaadhaar.uidai.gov.in.',
      'If not mapped, visit your bank branch and submit an Aadhaar Seeding & NPCI DBT Consent form.',
    ],
    mobile_linked: [
      'Check on myaadhaar.uidai.gov.in using Verify Email/Mobile Number.',
      'If unlinked or old number, visit any Aadhaar Seva Kendra to update your mobile number.',
    ],
  },
  hi: {
    own_name: [
      'अपनी पासबुक का पहला पेज देखें कि खाता केवल आपके नाम पर है।',
      'माता-पिता के खाते या जॉइंट अकाउंट में छात्रवृत्ति अक्सर रिजेक्ट हो जाती है।',
    ],
    active_12m: [
      'खाते में कम से कम ₹100 जमा करें या निकालें और पासबुक अपडेट कराएं।',
      'बैंक में पुष्टि करें कि आपका खाता Active (सक्रिय) है, Dormant नहीं।',
    ],
    aadhaar_seeded: [
      'आधार से जुड़े मोबाइल से *99*99# डायल करें या myaadhaar.uidai.gov.in पर Bank Seeding Status जांचें।',
      'यदि मैप नहीं है, तो बैंक शाखा में जाकर Aadhaar Seeding & NPCI DBT Consent फॉर्म जमा करें।',
    ],
    mobile_linked: [
      'myaadhaar.uidai.gov.in पर Verify Email/Mobile विकल्प से जांचें।',
      'यदि नंबर लिंक नहीं है या बदल गया है, तो नजदीकी आधार सेवा केंद्र पर अपडेट कराएं।',
    ],
  },
};

/**
 * Call POST /api/verdict with verified document fields and self-declared answers.
 * Supports tri-state answers ('yes' | 'no' | 'unknown' | boolean).
 * Any 'unknown' answer is normalized to an AMBER warning check.
 */
export async function getVerdict(
  fields,
  selfDeclared,
  language = 'en',
  options = {}
) {
  const unknownKeys = [];
  const normalizedDeclared = {};

  for (const key of ['own_name', 'active_12m', 'aadhaar_seeded', 'mobile_linked']) {
    const val = selfDeclared?.[key];
    if (val === 'unknown' || val === null || val === undefined) {
      unknownKeys.push(key);
      normalizedDeclared[key] = 'unknown';
    } else if (val === 'yes' || val === true) {
      normalizedDeclared[key] = true;
    } else {
      normalizedDeclared[key] = false;
    }
  }

  const payload = {
    aadhaar_name: (fields?.aadhaarName || '').trim(),
    bank_name: (fields?.bankName || '').trim(),
    aadhaar_dob: (fields?.aadhaarDob || '').trim(),
    bank_dob: (fields?.bankDob || '').trim(),
    ifsc: (fields?.ifsc || '').trim().toUpperCase(),
    account_no_last4: (fields?.accountLast4 || '').trim(),
    self_declared: normalizedDeclared,
    language,
    ...(options?.skipStats ? { skip_stats: true } : {}),
  };

  const extraDocs = fields?.extraDocs;
  if (
    extraDocs?.enabled ||
    extraDocs?.incomeName ||
    extraDocs?.incomeIssueDate ||
    extraDocs?.supportingName
  ) {
    payload.extra_docs = {
      enabled: Boolean(extraDocs?.enabled),
      income_name: (extraDocs?.incomeName || '').trim(),
      income_issue_date: (extraDocs?.incomeIssueDate || '').trim(),
      annual_income: (extraDocs?.annualIncome || '').trim(),
      supporting_name: (extraDocs?.supportingName || '').trim(),
      supporting_doc_type: (extraDocs?.supportingDocType || 'caste').trim(),
    };
  }

  const data = await fetchWithTimeout(`${API_BASE}/verdict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  // Ensure any "I don't know" declarations are surfaced as AMBER checks
  let checks = Array.isArray(data?.checks) ? [...data.checks] : [];
  if (unknownKeys.length > 0) {
    const langSteps = UNKNOWN_FIX_STEPS[language] || UNKNOWN_FIX_STEPS.en;
    const unknownText =
      language === 'hi' ? 'अनिश्चित (मुझे नहीं पता)' : 'Unsure (I don\'t know)';
    const unknownReason =
      language === 'hi'
        ? 'आपने "मुझे नहीं पता" चुना है — कृपया बैंक से इसकी पुष्टि करें।'
        : 'Marked as unsure — verify this with your bank before disbursement.';

    unknownKeys.forEach((key) => {
      const idx = checks.findIndex((c) => c.id === key);
      if (idx !== -1 && checks[idx]?.status === 'amber') {
        return;
      }
      const amberCheck = {
        id: key,
        status: 'amber',
        found: unknownText,
        reason_code: `UNKNOWN_${key.toUpperCase()}`,
        reason: unknownReason,
        fix_steps: langSteps[key] || [],
      };
      if (idx !== -1) {
        checks[idx] = amberCheck;
      } else {
        checks.push(amberCheck);
      }
    });
  }

  const hasRed = checks.some((c) => c.status === 'red');
  const hasAmber = checks.some((c) => c.status === 'amber');
  const overall = hasRed ? 'red' : hasAmber ? 'amber' : data?.overall || 'green';
  const issuesFound = checks.filter((c) => c.status !== 'green').length;

  return {
    overall,
    checks,
    ifsc_details: data?.ifsc_details || null,
    verified_docs: data?.verified_docs || {
      aadhaar_bank: overall,
      income: 'unchecked',
      supporting: 'unchecked',
    },
    explanation: data?.explanation || {
      lang: language,
      text: '',
      audio_url: null,
    },
    bank_letter: data?.bank_letter || '',
    stats: {
      total_checks: checks.length || data?.stats?.total_checks || 0,
      issues_found: issuesFound,
      students_checked: data?.stats?.students_checked,
    },
  };
}

/**
 * Live RBI/Razorpay IFSC branch lookup via GET /api/ifsc/{code}.
 * Returns null cleanly on network error or timeout.
 */
export async function lookupIfsc(code) {
  const clean = String(code || '').trim().toUpperCase();
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(clean)) return null;
  try {
    return await fetchWithTimeout(
      `${API_BASE}/ifsc/${encodeURIComponent(clean)}`,
      { method: 'GET' },
      5000
    );
  } catch {
    return null;
  }
}

const PREVIEW_TITLES = new Set([
  'mr',
  'mrs',
  'ms',
  'miss',
  'shri',
  'smt',
  'kumari',
  'km',
  'dr',
  'late',
  'sri',
  'thiru',
  'prof',
]);

const PREVIEW_VARIANTS = {
  mohd: 'mohammad',
  md: 'mohammad',
  muhammad: 'mohammad',
  mohammed: 'mohammad',
  kr: 'kumar',
  kmr: 'kumar',
  chn: 'chandra',
  ch: 'chandra',
};

function tokenizePreviewName(name) {
  const cleaned = String(name || '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];
  return cleaned
    .split(' ')
    .filter((tok) => tok && !PREVIEW_TITLES.has(tok))
    .map((tok) => PREVIEW_VARIANTS[tok] || tok);
}

/**
 * Lightweight client-side name comparison preview for instant typing feedback.
 */
export function previewNameMatch(aadhaarName, bankName) {
  const aTokens = tokenizePreviewName(aadhaarName);
  const bTokens = tokenizePreviewName(bankName);
  if (aTokens.length === 0 || bTokens.length === 0) {
    return { status: 'empty', score: 0, aTokens, bTokens };
  }

  const aJoined = aTokens.join(' ');
  const bJoined = bTokens.join(' ');
  if (aJoined === bJoined) {
    return { status: 'exact', score: 1, aTokens, bTokens };
  }

  const aSorted = [...aTokens].sort().join(' ');
  const bSorted = [...bTokens].sort().join(' ');
  if (aSorted === bSorted) {
    return { status: 'variant', score: 0.92, aTokens, bTokens };
  }

  // Check initial / subset expansion (e.g., "r kumar" vs "rahul kumar")
  const shorter = aTokens.length <= bTokens.length ? aTokens : bTokens;
  const longer = aTokens.length <= bTokens.length ? bTokens : aTokens;
  const used = new Set();
  let matchedCount = 0;

  for (const sTok of shorter) {
    const exactIdx = longer.findIndex((lTok, idx) => !used.has(idx) && lTok === sTok);
    if (exactIdx !== -1) {
      used.add(exactIdx);
      matchedCount += 1;
      continue;
    }
    const initIdx = longer.findIndex(
      (lTok, idx) =>
        !used.has(idx) &&
        ((sTok.length === 1 && lTok.startsWith(sTok)) ||
          (lTok.length === 1 && sTok.startsWith(lTok)))
    );
    if (initIdx !== -1) {
      used.add(initIdx);
      matchedCount += 0.85;
    }
  }

  const ratio = matchedCount / Math.max(aTokens.length, bTokens.length);
  if (ratio >= 0.72) {
    return { status: 'variant', score: Number(ratio.toFixed(2)), aTokens, bTokens };
  }
  return { status: 'mismatch', score: Number(ratio.toFixed(2)), aTokens, bTokens };
}

/**
 * Fetch real anonymous usage stats from GET /api/stats.
 */
export async function getStats() {
  return fetchWithTimeout(`${API_BASE}/stats`, { method: 'GET' }, 5000);
}

/**
 * Run batch pre-check via POST /api/batch-check.
 * Accepts either { rows } or { csv_text }.
 */
export async function runBatchCheck({ rows, csvText, language = 'en' }) {
  const payload = csvText
    ? { csv_text: csvText, language }
    : { rows, language };
  return fetchWithTimeout(`${API_BASE}/batch-check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

/**
 * Health check helper (optional).
 */
export async function checkHealth() {
  return fetchWithTimeout(`${API_BASE}/health`, { method: 'GET' }, 5000);
}

/**
 * Search & filter curated government scholarships via POST /api/scholarships.
 * Falls back cleanly to a local filtered catalog if endpoint is unreachable.
 */
export async function searchScholarships(filters = {}, fallbackCatalog = []) {
  try {
    return await fetchWithTimeout(
      `${API_BASE}/scholarships`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(filters),
      },
      7000
    );
  } catch {
    const q = String(filters.query || '').trim().toLowerCase();
    const cat = String(filters.category || 'all').toLowerCase();
    const edu = String(filters.education || 'all').toLowerCase();
    const gender = String(filters.gender || 'all').toLowerCase();
    const state = String(filters.state || 'all').toLowerCase();
    const incNum = Number(String(filters.annual_income || '').replace(/[^\d]/g, '')) || 0;
    const dbtStatus = String(filters.dbt_status || 'unchecked').toLowerCase();
    const verifiedDocs = filters.verified_docs || {};

    const schemes = fallbackCatalog
      .filter((s) => {
        if (cat !== 'all' && !s.categories.some((c) => c.toLowerCase() === cat)) {
          return false;
        }
        if (edu !== 'all' && !s.education_levels.includes(edu)) {
          return false;
        }
        if (gender === 'male' && s.gender === 'female') {
          return false;
        }
        if (
          state !== 'all' &&
          !s.states.some((st) => st.toLowerCase() === 'all india' || st.toLowerCase() === state)
        ) {
          return false;
        }
        if (incNum > 0 && incNum > s.max_income_inr) {
          return false;
        }
        if (q) {
          const hay = `${s.name_en} ${s.name_hi} ${s.provider_en} ${s.eligibility_en} ${s.portal_name} ${s.tags.join(' ')}`.toLowerCase();
          if (!q.split(/\s+/).every((term) => hay.includes(term))) return false;
        }
        return true;
      })
      .map((s) => {
        const doc_statuses = {};
        s.required_docs.forEach((docKey) => {
          if (docKey === 'aadhaar_bank') {
            doc_statuses[docKey] =
              dbtStatus === 'green'
                ? 'verified'
                : dbtStatus === 'amber' || dbtStatus === 'red'
                ? 'warning'
                : 'pending';
          } else {
            const st = String(verifiedDocs[docKey] || '').toLowerCase();
            doc_statuses[docKey] =
              st === 'green'
                ? 'verified'
                : st === 'amber' || st === 'red'
                ? 'warning'
                : 'pending';
          }
        });
        return { ...s, doc_statuses };
      });

    return {
      total_catalog: fallbackCatalog.length,
      matched_count: schemes.length,
      dbt_status: dbtStatus,
      schemes,
      offline_fallback: true,
    };
  }
}
