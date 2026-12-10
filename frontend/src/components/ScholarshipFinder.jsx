import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FiAward,
  FiSearch,
  FiCheckCircle,
  FiAlertTriangle,
  FiShield,
  FiExternalLink,
  FiRefreshCw,
  FiFilter,
  FiClock,
  FiInfo,
} from 'react-icons/fi';
import { searchScholarships } from '../utils/api';
import { CarvedArchDivider, Interactive3DCard } from './HeritageArt';

const FALLBACK_SCHOLARSHIPS = [
  {
    id: 'nsp-csss',
    name_en: 'PM-USP Central Sector Scheme of Scholarship (CSSS)',
    name_hi: 'प्रधानमंत्री-USP केंद्रीय क्षेत्र छात्रवृत्ति योजना (CSSS)',
    provider_en: 'Department of Higher Education (NSP)',
    provider_hi: 'उच्च शिक्षा विभाग (NSP पोर्टल)',
    categories: ['General', 'EWS', 'OBC', 'SC', 'ST'],
    education_levels: ['ug', 'pg'],
    gender: 'all',
    states: ['All India'],
    max_income_inr: 450000,
    amount_en: '₹12,000/yr (UG first 3 yrs) to ₹20,000/yr (4th/5th yr & PG)',
    amount_hi: '₹12,000/वर्ष (UG प्रथम 3 वर्ष) से ₹20,000/वर्ष (4/5वें वर्ष व PG)',
    eligibility_en: 'Top 20th percentile in Class 12 Board exams; regular full-time degree students.',
    eligibility_hi: '12वीं बोर्ड परीक्षा में शीर्ष 20 पर्सेंटाइल; नियमित पूर्णकालिक डिग्री छात्र।',
    required_docs: ['aadhaar_bank', 'income', 'bonafide'],
    portal_name: 'National Scholarship Portal (NSP)',
    portal_url: 'https://scholarships.gov.in/',
    tags: ['central', 'merit', 'ug', 'pg', 'nsp'],
  },
  {
    id: 'aicte-pragati',
    name_en: 'AICTE Pragati Scholarship for Girl Students',
    name_hi: 'छात्राओं के लिए AICTE प्रगति छात्रवृत्ति योजना',
    provider_en: 'AICTE (via NSP)',
    provider_hi: 'AICTE (NSP के माध्यम से)',
    categories: ['General', 'EWS', 'OBC', 'SC', 'ST'],
    education_levels: ['diploma', 'ug'],
    gender: 'female',
    states: ['All India'],
    max_income_inr: 800000,
    amount_en: '₹50,000 per annum (up to 2 girls per family)',
    amount_hi: '₹50,000 प्रति वर्ष (प्रति परिवार अधिकतम 2 छात्राएं)',
    eligibility_en: 'Girl students admitted to 1st year of AICTE-approved technical Diploma/Degree.',
    eligibility_hi: 'AICTE-अनुमोदित तकनीकी डिप्लोमा/डिग्री के प्रथम वर्ष में प्रवेशित छात्राएं।',
    required_docs: ['aadhaar_bank', 'income', 'bonafide'],
    portal_name: 'NSP / AICTE Portal',
    portal_url: 'https://scholarships.gov.in/',
    tags: ['girls', 'female', 'aicte', 'engineering', 'diploma', 'technical'],
  },
  {
    id: 'aicte-saksham',
    name_en: 'AICTE Saksham Scholarship (Specially Abled Students)',
    name_hi: 'AICTE सक्षम छात्रवृत्ति (दिव्यांग छात्रों हेतु)',
    provider_en: 'AICTE (via NSP)',
    provider_hi: 'AICTE (NSP के माध्यम से)',
    categories: ['General', 'EWS', 'OBC', 'SC', 'ST'],
    education_levels: ['diploma', 'ug'],
    gender: 'all',
    states: ['All India'],
    max_income_inr: 800000,
    amount_en: '₹50,000 per annum towards tuition & incidentals',
    amount_hi: '₹50,000 प्रति वर्ष (शिक्षण व अन्य व्यय हेतु)',
    eligibility_en: 'Specially abled students (≥40% disability) in AICTE-approved Diploma/Degree courses.',
    eligibility_hi: 'AICTE-अनुमोदित डिप्लोमा/डिग्री में अध्ययनरत दिव्यांग छात्र (≥40% दिव्यांगता)।',
    required_docs: ['aadhaar_bank', 'income', 'bonafide', 'supporting'],
    portal_name: 'NSP / AICTE Portal',
    portal_url: 'https://scholarships.gov.in/',
    tags: ['pwd', 'disability', 'aicte', 'engineering', 'diploma'],
  },
  {
    id: 'post-matric-sc',
    name_en: 'Post-Matric Scholarship for SC Students',
    name_hi: 'अनुसूचित जाति (SC) पोस्ट-मैट्रिक छात्रवृत्ति योजना',
    provider_en: 'Ministry of Social Justice & Empowerment',
    provider_hi: 'सामाजिक न्याय और अधिकारिता मंत्रालय',
    categories: ['SC'],
    education_levels: ['school', 'diploma', 'ug', 'pg'],
    gender: 'all',
    states: ['All India'],
    max_income_inr: 250000,
    amount_en: 'Compulsory non-refundable fees + Academic allowance via Aadhaar DBT',
    amount_hi: 'अनिवार्य गैर-वापसी शुल्क + आधार DBT द्वारा शैक्षणिक भत्ता',
    eligibility_en: 'SC students studying post-Class 10 (11th, ITI, Diploma, UG, PG); family income ≤ ₹2.5L.',
    eligibility_hi: 'कक्षा 10 के बाद अध्ययनरत SC छात्र (11वीं, ITI, डिप्लोमा, UG, PG); आय ≤ ₹2.5 लाख।',
    required_docs: ['aadhaar_bank', 'income', 'supporting', 'bonafide'],
    portal_name: 'NSP / State DBT Portals',
    portal_url: 'https://scholarships.gov.in/',
    tags: ['sc', 'post-matric', 'dbt', 'social justice', 'college'],
  },
  {
    id: 'post-matric-st',
    name_en: 'Post-Matric Scholarship for ST Students',
    name_hi: 'अनुसूचित जनजाति (ST) पोस्ट-मैट्रिक छात्रवृत्ति योजना',
    provider_en: 'Ministry of Tribal Affairs',
    provider_hi: 'जनजातीय कार्य मंत्रालय',
    categories: ['ST'],
    education_levels: ['school', 'diploma', 'ug', 'pg'],
    gender: 'all',
    states: ['All India'],
    max_income_inr: 250000,
    amount_en: 'Full approved tuition fee reimbursement + monthly maintenance allowance',
    amount_hi: 'स्वीकृत शिक्षण शुल्क की प्रतिपूर्ति + मासिक निर्वाह भत्ता',
    eligibility_en: 'ST students in Class 11 through PhD with valid Caste & Income certificates.',
    eligibility_hi: 'कक्षा 11 से पीएचडी तक अध्ययनरत ST छात्र (वैध जाति व आय प्रमाण पत्र सहित)।',
    required_docs: ['aadhaar_bank', 'income', 'supporting', 'bonafide'],
    portal_name: 'NSP / State Tribal Portal',
    portal_url: 'https://scholarships.gov.in/',
    tags: ['st', 'tribal', 'post-matric', 'dbt'],
  },
  {
    id: 'pm-yasasvi-obc-ebc',
    name_en: 'PM-YASASVI Post-Matric Scholarship (OBC / EBC / DNT)',
    name_hi: 'PM-YASASVI पोस्ट-मैट्रिक छात्रवृत्ति (OBC / EBC / DNT)',
    provider_en: 'Ministry of Social Justice & Empowerment',
    provider_hi: 'सामाजिक न्याय और अधिकारिता मंत्रालय',
    categories: ['OBC', 'EWS'],
    education_levels: ['school', 'diploma', 'ug', 'pg'],
    gender: 'all',
    states: ['All India'],
    max_income_inr: 250000,
    amount_en: 'Academic allowance ₹5,000–₹20,000/yr + eligible fee support',
    amount_hi: '₹5,000–₹20,000/वर्ष शैक्षणिक भत्ता + पात्र शुल्क सहायता',
    eligibility_en: 'OBC, Economically Backward Class (EBC) & DNT post-matric students (income ≤ ₹2.5L).',
    eligibility_hi: 'OBC, आर्थिक रूप से पिछड़ा वर्ग (EBC) एवं DNT छात्र (पारिवारिक आय ≤ ₹2.5 लाख)।',
    required_docs: ['aadhaar_bank', 'income', 'supporting', 'bonafide'],
    portal_name: 'NSP / State Portals',
    portal_url: 'https://scholarships.gov.in/',
    tags: ['obc', 'ebc', 'ews', 'yasasvi', 'post-matric'],
  },
  {
    id: 'nsp-mcm-minority',
    name_en: 'Merit-cum-Means Scholarship (Technical & Professional)',
    name_hi: 'मेधा-सह-साधन छात्रवृत्ति (तकनीकी व व्यावसायिक पाठ्यक्रम)',
    provider_en: 'Ministry of Minority Affairs (via NSP)',
    provider_hi: 'अल्पसंख्यक कार्य मंत्रालय (NSP पोर्टल)',
    categories: ['Minority'],
    education_levels: ['ug', 'pg'],
    gender: 'all',
    states: ['All India'],
    max_income_inr: 250000,
    amount_en: 'Up to ₹20,000/yr course fee + maintenance allowance via PFMS/DBT',
    amount_hi: '₹20,000/वर्ष तक पाठ्यक्रम शुल्क + PFMS/DBT निर्वाह भत्ता',
    eligibility_en: 'Notified minority students in technical/professional UG/PG courses with ≥50% marks.',
    eligibility_hi: 'तकनीकी/व्यावसायिक UG/PG में ≥50% अंकों वाले अल्पसंख्यक समुदाय के छात्र।',
    required_docs: ['aadhaar_bank', 'income', 'supporting', 'bonafide'],
    portal_name: 'National Scholarship Portal (NSP)',
    portal_url: 'https://scholarships.gov.in/',
    tags: ['minority', 'merit cum means', 'professional', 'engineering', 'medical'],
  },
  {
    id: 'nmms-school',
    name_en: 'National Means-cum-Merit Scholarship (NMMS)',
    name_hi: 'राष्ट्रीय आय एवं योग्यता आधारित छात्रवृत्ति (NMMS)',
    provider_en: 'Department of School Education & Literacy',
    provider_hi: 'स्कूल शिक्षा और साक्षरता विभाग',
    categories: ['General', 'EWS', 'OBC', 'SC', 'ST'],
    education_levels: ['school'],
    gender: 'all',
    states: ['All India'],
    max_income_inr: 350000,
    amount_en: '₹12,000 per annum (₹1,000/month) for Classes 9 to 12',
    amount_hi: 'कक्षा 9 से 12 तक ₹12,000 प्रति वर्ष (₹1,000/माह)',
    eligibility_en: 'Students studying in Govt/aided schools passing state NMMS exam in Class 8.',
    eligibility_hi: 'सरकारी/सहायता प्राप्त विद्यालय में कक्षा 8 NMMS परीक्षा उत्तीर्ण छात्र।',
    required_docs: ['aadhaar_bank', 'income', 'bonafide'],
    portal_name: 'National Scholarship Portal (NSP)',
    portal_url: 'https://scholarships.gov.in/',
    tags: ['school', 'nmms', 'class 9', 'class 10', 'class 12'],
  },
  {
    id: 'mahadbt-rajarshi-ebc',
    name_en: 'Rajarshi Chhatrapati Shahu Maharaj Shikshan Shulkh (MahaDBT EBC)',
    name_hi: 'राजर्षि छत्रपति शाहू महाराज शिक्षण शुल्क योजना (MahaDBT)',
    provider_en: 'Government of Maharashtra (MahaDBT)',
    provider_hi: 'महाराष्ट्र शासन (MahaDBT पोर्टल)',
    categories: ['General', 'EWS'],
    education_levels: ['diploma', 'ug', 'pg'],
    gender: 'all',
    states: ['Maharashtra'],
    max_income_inr: 800000,
    amount_en: '50% to 100% tuition & exam fee reimbursement (DBT linked)',
    amount_hi: '50% से 100% शिक्षण एवं परीक्षा शुल्क प्रतिपूर्ति (DBT लिंक)',
    eligibility_en: 'Maharashtra domicile students in CAP-round UG/PG/Diploma (family income ≤ ₹8L).',
    eligibility_hi: 'CAP राउंड से प्रवेशित महाराष्ट्र निवासी छात्र (पारिवारिक आय ≤ ₹8 लाख)।',
    required_docs: ['aadhaar_bank', 'income', 'supporting', 'bonafide'],
    portal_name: 'MahaDBT Portal',
    portal_url: 'https://mahadbt.maharashtra.gov.in/',
    tags: ['maharashtra', 'mahadbt', 'ebc', 'tuition', 'general', 'engineering'],
  },
  {
    id: 'mahadbt-obc-postmatric',
    name_en: 'MahaDBT Post-Matric Scholarship to OBC / VJNT / SBC Students',
    name_hi: 'MahaDBT OBC / VJNT / SBC पोस्ट-मैट्रिक छात्रवृत्ति',
    provider_en: 'Government of Maharashtra (MahaDBT)',
    provider_hi: 'महाराष्ट्र शासन (MahaDBT पोर्टल)',
    categories: ['OBC'],
    education_levels: ['diploma', 'ug', 'pg'],
    gender: 'all',
    states: ['Maharashtra'],
    max_income_inr: 150000,
    amount_en: 'Tuition fee waiver + maintenance allowance credited via NPCI Aadhaar DBT',
    amount_hi: 'ट्यूशन फीस माफी + NPCI आधार DBT द्वारा निर्वाह भत्ता',
    eligibility_en: 'Maharashtra domicile OBC/VJNT/SBC students with Non-Creamy Layer & NPCI seeded account.',
    eligibility_hi: 'महाराष्ट्र निवासी OBC/VJNT/SBC छात्र (नॉन-क्रीमी लेयर व NPCI सीडेड खाता अनिवार्य)।',
    required_docs: ['aadhaar_bank', 'income', 'supporting', 'bonafide'],
    portal_name: 'MahaDBT Portal',
    portal_url: 'https://mahadbt.maharashtra.gov.in/',
    tags: ['maharashtra', 'mahadbt', 'obc', 'vjnt', 'ncl', 'npci'],
  },
];

function formatIncomeCeiling(amount, language) {
  const num = Number(amount);
  if (!num) return '';
  return language === 'hi'
    ? `₹${num.toLocaleString('en-IN')}`
    : `₹${num.toLocaleString('en-IN')}`;
}

export default function ScholarshipFinder({
  language,
  verdict,
  fields,
  onRunDbtCheck,
  t,
}) {
  const isHi = language === 'hi';
  const dbtStatus = verdict?.overall || 'unchecked';
  const verifiedDocs = verdict?.verified_docs || {};

  // Auto-seed income ceiling from verified Income Certificate if available
  const detectedIncome = Number(
    String(fields?.extraDocs?.annualIncome || '').replace(/[^\d]/g, '')
  );

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [education, setEducation] = useState('all');
  const [incomeBracket, setIncomeBracket] = useState(
    detectedIncome > 0 && detectedIncome <= 150000
      ? '150000'
      : detectedIncome > 0 && detectedIncome <= 250000
      ? '250000'
      : detectedIncome > 0 && detectedIncome <= 450000
      ? '450000'
      : detectedIncome > 0 && detectedIncome <= 800000
      ? '800000'
      : 'all'
  );
  const [stateFilter, setStateFilter] = useState('All India');
  const [gender, setGender] = useState('all');

  const [loading, setLoading] = useState(false);
  const [schemes, setSchemes] = useState(FALLBACK_SCHOLARSHIPS);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      const res = await searchScholarships(
        {
          query,
          category: category === 'All' ? 'all' : category,
          education,
          annual_income: incomeBracket === 'all' ? '' : incomeBracket,
          state: stateFilter === 'All India' ? 'all' : stateFilter,
          gender,
          dbt_status: dbtStatus,
          verified_docs: verifiedDocs,
        },
        FALLBACK_SCHOLARSHIPS
      );
      if (!cancelled && Array.isArray(res?.schemes)) {
        setSchemes(res.schemes);
        setLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    query,
    category,
    education,
    incomeBracket,
    stateFilter,
    gender,
    dbtStatus,
    verifiedDocs?.income,
    verifiedDocs?.supporting,
  ]);

  const handleReset = () => {
    setQuery('');
    setCategory('All');
    setEducation('all');
    setIncomeBracket('all');
    setStateFilter('All India');
    setGender('all');
  };

  const bannerConfig =
    dbtStatus === 'green'
      ? {
          wrap: 'bg-gradient-to-br from-emerald-50 to-emerald-100/80 border-emerald-300',
          iconWrap: 'bg-emerald-600 text-white',
          Icon: FiCheckCircle,
          title: t('scholarships.bannerGreenTitle'),
          sub: t('scholarships.bannerGreenSub'),
        }
      : dbtStatus === 'amber' || dbtStatus === 'red'
      ? {
          wrap: 'bg-gradient-to-br from-amber-50 to-red-50/70 border-amber-300',
          iconWrap: 'bg-amber-500 text-indigo-950',
          Icon: FiAlertTriangle,
          title: t('scholarships.bannerWarnTitle'),
          sub: t('scholarships.bannerWarnSub'),
        }
      : {
          wrap: 'glass-heritage-card border-amber-300/80',
          iconWrap: 'bg-indigo-900 text-amber-200',
          Icon: FiShield,
          title: t('scholarships.bannerUncheckedTitle'),
          sub: t('scholarships.bannerUncheckedSub'),
        };

  const BannerIcon = bannerConfig.Icon;

  const summaryDocPills = [
    {
      key: 'aadhaar_bank',
      label: t('scholarships.docBadges.aadhaar_bank'),
      status: dbtStatus,
    },
    ...(verifiedDocs.income && verifiedDocs.income !== 'unchecked'
      ? [
          {
            key: 'income',
            label: t('scholarships.docBadges.income'),
            status: verifiedDocs.income,
          },
        ]
      : []),
    ...(verifiedDocs.supporting && verifiedDocs.supporting !== 'unchecked'
      ? [
          {
            key: 'supporting',
            label: t('scholarships.docBadges.supporting'),
            status: verifiedDocs.supporting,
          },
        ]
      : []),
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Verification Status Banner */}
      <div
        className={`rounded-3xl border-2 p-5 shadow-[0_12px_26px_-10px_rgba(30,27,75,0.2)] space-y-3 ${bannerConfig.wrap}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-md ${bannerConfig.iconWrap}`}
            >
              <BannerIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-extrabold text-base sm:text-lg text-indigo-950">
                {bannerConfig.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 mt-0.5">
                {bannerConfig.sub}
              </p>
            </div>
          </div>

          {dbtStatus === 'unchecked' && onRunDbtCheck && (
            <button
              type="button"
              onClick={onRunDbtCheck}
              className="btn-3d-emerald inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl font-extrabold text-xs sm:text-sm shrink-0"
            >
              <FiShield className="w-4 h-4" />
              <span>{t('scholarships.bannerRunCheckBtn')}</span>
            </button>
          )}
        </div>

        {/* Live Document Verification Pills */}
        {dbtStatus !== 'unchecked' && (
          <div className="flex flex-wrap gap-2 pt-1">
            {summaryDocPills.map((pill) => {
              const isOk = pill.status === 'green';
              return (
                <span
                  key={pill.key}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-extrabold ${
                    isOk
                      ? 'bg-white/95 border-emerald-300 text-emerald-900'
                      : 'bg-white/95 border-amber-300 text-amber-950'
                  }`}
                >
                  {isOk ? (
                    <FiCheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <FiAlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  )}
                  <span>{pill.label}</span>
                  <span className="opacity-70">
                    ({isOk ? t('scholarships.docStatus.verified') : t('scholarships.docStatus.warning')})
                  </span>
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Search & Filter Card */}
      <div className="glass-heritage-card carved-corner-frame rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-950 text-amber-200 border border-amber-300/40 text-xs font-bold">
            <FiAward className="w-3.5 h-3.5 text-amber-300" />
            <span>{t('scholarships.badge')}</span>
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-indigo-950">
            {t('scholarships.title')}
          </h1>
          <p className="text-sm text-slate-600">{t('scholarships.subtitle')}</p>
        </div>

        {/* Search Input */}
        <div className="relative">
          <FiSearch className="w-5 h-5 text-indigo-700 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('scholarships.searchPlaceholder')}
            className="w-full pl-11 pr-4 py-3.5 min-h-[50px] rounded-2xl border-2 border-amber-200/80 bg-white/90 focus:bg-white focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200 text-sm sm:text-base font-semibold shadow-inner"
          />
        </div>

        {/* Category Pills */}
        <div className="space-y-1.5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <FiFilter className="w-3.5 h-3.5 text-amber-700" />
            <span>{t('scholarships.filterCategory')}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {['All', 'General', 'EWS', 'OBC', 'SC', 'ST', 'Minority'].map(
              (cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-extrabold transition-all border ${
                      active
                        ? 'bg-indigo-950 text-amber-200 border-amber-300/60 shadow-inner'
                        : 'bg-white border-amber-200 text-indigo-950 hover:bg-amber-50 shadow-[0_2px_0_#fde68a]'
                    }`}
                  >
                    {cat === 'All' ? t('scholarships.allOption') : cat}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* Secondary Dropdown Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-indigo-950">
              {t('scholarships.filterEducation')}
            </label>
            <select
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              className="w-full px-3 py-2.5 min-h-[44px] rounded-xl border-2 border-amber-200/80 bg-white text-sm font-semibold text-indigo-950 focus:outline-none focus:border-amber-500"
            >
              <option value="all">{t('scholarships.educations.all')}</option>
              <option value="school">{t('scholarships.educations.school')}</option>
              <option value="diploma">{t('scholarships.educations.diploma')}</option>
              <option value="ug">{t('scholarships.educations.ug')}</option>
              <option value="pg">{t('scholarships.educations.pg')}</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-indigo-950">
              {t('scholarships.filterIncome')}
            </label>
            <select
              value={incomeBracket}
              onChange={(e) => setIncomeBracket(e.target.value)}
              className="w-full px-3 py-2.5 min-h-[44px] rounded-xl border-2 border-amber-200/80 bg-white text-sm font-semibold text-indigo-950 focus:outline-none focus:border-amber-500"
            >
              <option value="all">{t('scholarships.incomes.all')}</option>
              <option value="150000">{t('scholarships.incomes.150000')}</option>
              <option value="250000">{t('scholarships.incomes.250000')}</option>
              <option value="450000">{t('scholarships.incomes.450000')}</option>
              <option value="800000">{t('scholarships.incomes.800000')}</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-indigo-950">
              {t('scholarships.filterState')}
            </label>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="w-full px-3 py-2.5 min-h-[44px] rounded-xl border-2 border-amber-200/80 bg-white text-sm font-semibold text-indigo-950 focus:outline-none focus:border-amber-500"
            >
              <option value="All India">{t('scholarships.allIndia')}</option>
              <option value="Maharashtra">Maharashtra</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-indigo-950">
              {t('scholarships.filterGender')}
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full px-3 py-2.5 min-h-[44px] rounded-xl border-2 border-amber-200/80 bg-white text-sm font-semibold text-indigo-950 focus:outline-none focus:border-amber-500"
            >
              <option value="all">{t('scholarships.genders.all')}</option>
              <option value="female">{t('scholarships.genders.female')}</option>
              <option value="male">{t('scholarships.genders.male')}</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs font-bold text-slate-600">
          <span>
            {loading
              ? '...'
              : t('scholarships.resultsCount', { count: schemes.length })}
          </span>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-indigo-800 hover:underline font-extrabold"
          >
            <FiRefreshCw className="w-3.5 h-3.5" />
            <span>{t('scholarships.resetFilters')}</span>
          </button>
        </div>
      </div>

      <CarvedArchDivider label={t('scholarships.resultsCount', { count: schemes.length })} />

      {/* Scheme Results Grid */}
      {schemes.length === 0 ? (
        <div className="glass-heritage-card rounded-3xl p-8 text-center space-y-3">
          <p className="font-display font-extrabold text-lg text-indigo-950">
            {t('scholarships.emptyTitle')}
          </p>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {t('scholarships.emptyDesc')}
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="btn-3d-indigo inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm"
          >
            <FiRefreshCw className="w-4 h-4" />
            <span>{t('scholarships.resetFilters')}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {schemes.map((scheme) => {
            const name = isHi ? scheme.name_hi : scheme.name_en;
            const provider = isHi ? scheme.provider_hi : scheme.provider_en;
            const amount = isHi ? scheme.amount_hi : scheme.amount_en;
            const elig = isHi ? scheme.eligibility_hi : scheme.eligibility_en;
            const docStatuses = scheme.doc_statuses || {};

            return (
              <Interactive3DCard
                key={scheme.id}
                intensity={4}
                className="glass-heritage-card carved-corner-frame rounded-3xl p-5 flex flex-col justify-between space-y-4 h-full"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-indigo-950 text-amber-200 border border-amber-300/40 text-[11px] font-bold">
                      {provider}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-950 border border-amber-300 text-[11px] font-extrabold">
                      {t('scholarships.incomeLimitLabel', {
                        amount: formatIncomeCeiling(scheme.max_income_inr, language),
                      })}
                    </span>
                  </div>

                  <h3 className="font-display font-extrabold text-base sm:text-lg text-indigo-950 leading-snug">
                    {name}
                  </h3>

                  <div className="rounded-xl bg-emerald-50/90 border border-emerald-200 px-3 py-2 text-xs font-extrabold text-emerald-950">
                    {amount}
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {elig}
                  </p>

                  {/* Category + State Tags */}
                  <div className="flex flex-wrap gap-1.5">
                    {scheme.categories.map((c) => (
                      <span
                        key={c}
                        className="px-2 py-0.5 rounded-md bg-white border border-amber-200 text-[11px] font-bold text-indigo-900"
                      >
                        {c}
                      </span>
                    ))}
                    {scheme.states.map((st) => (
                      <span
                        key={st}
                        className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-[11px] font-bold text-indigo-800"
                      >
                        {st}
                      </span>
                    ))}
                  </div>

                  {/* Required Document Checklist + Live Verified Status */}
                  <div className="pt-2 border-t border-amber-200/70 space-y-1.5">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {t('scholarships.requiredDocsTitle')}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {scheme.required_docs.map((docKey) => {
                        const ds = docStatuses[docKey] || 'pending';
                        const badgeClass =
                          ds === 'verified'
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                            : ds === 'warning'
                            ? 'bg-amber-100 text-amber-950 border-amber-300'
                            : 'bg-slate-100 text-slate-700 border-slate-300';
                        const Icon =
                          ds === 'verified'
                            ? FiCheckCircle
                            : ds === 'warning'
                            ? FiAlertTriangle
                            : FiClock;

                        return (
                          <span
                            key={docKey}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${badgeClass}`}
                          >
                            <Icon className="w-3 h-3 shrink-0" />
                            <span>{t(`scholarships.docBadges.${docKey}`)}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <a
                  href={scheme.portal_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-3d-indigo w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl font-extrabold text-xs sm:text-sm"
                >
                  <span>{t('scholarships.applyBtn')} ({scheme.portal_name})</span>
                  <FiExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </Interactive3DCard>
            );
          })}
        </div>
      )}

      {/* Honest Disclaimer */}
      <div className="rounded-2xl bg-amber-50/90 border border-amber-300/80 p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
        <FiInfo className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <span className="font-medium leading-relaxed">
          {t('scholarships.disclaimer')}
        </span>
      </div>
    </motion.div>
  );
}
