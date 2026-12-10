import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import enStrings from './i18n/en.json';
import hiStrings from './i18n/hi.json';
import Header from './components/Header';
import Footer from './components/Footer';
import ArchitectureModal from './components/ArchitectureModal';
import { JaliLatticeOverlay } from './components/HeritageArt';
import Home from './pages/Home';
import LanguageSelector from './components/LanguageSelector';
import PrivacyNotice from './components/PrivacyNotice';
import DocumentUpload from './components/DocumentUpload';
import EditableFields from './components/EditableFields';
import SelfDeclaration from './components/SelfDeclaration';
import LoadingScreen from './components/LoadingScreen';
import ResultScreen from './components/ResultScreen';
import BankLetter from './components/BankLetter';
import BatchCheck from './components/BatchCheck';
import ScholarshipFinder from './components/ScholarshipFinder';
import { extractDocuments, getStats, getVerdict } from './utils/api';

const STEPS = {
  HOME: 'HOME',
  LANGUAGE_SELECT: 'LANGUAGE_SELECT',
  PRIVACY_NOTICE: 'PRIVACY_NOTICE',
  DOCUMENT_UPLOAD: 'DOCUMENT_UPLOAD',
  EDITABLE_FIELDS: 'EDITABLE_FIELDS',
  SELF_DECLARATION: 'SELF_DECLARATION',
  LOADING: 'LOADING',
  RESULT: 'RESULT',
  BANK_LETTER: 'BANK_LETTER',
};

const PROGRESS_ORDER = [
  STEPS.LANGUAGE_SELECT,
  STEPS.PRIVACY_NOTICE,
  STEPS.DOCUMENT_UPLOAD,
  STEPS.EDITABLE_FIELDS,
  STEPS.SELF_DECLARATION,
  STEPS.RESULT,
];

const INITIAL_EXTRA_DOCS = {
  enabled: false,
  incomeName: '',
  incomeIssueDate: '',
  annualIncome: '',
  supportingDocType: 'caste',
  supportingName: '',
};

const INITIAL_FIELDS = {
  aadhaarName: '',
  aadhaarDob: '',
  bankName: '',
  ifsc: '',
  accountLast4: '',
  bankDob: '',
  extraDocs: INITIAL_EXTRA_DOCS,
};

const INITIAL_DECLARATIONS = {
  own_name: 'yes',
  active_12m: 'yes',
  aadhaar_seeded: 'unknown',
  mobile_linked: 'yes',
};

export default function App() {
  const [language, setLanguage] = useState('en');
  const [mode, setMode] = useState('student'); // 'student' | 'batch'
  const [step, setStep] = useState(STEPS.HOME);
  const [direction, setDirection] = useState(1);
  const [isArchOpen, setIsArchOpen] = useState(false);

  const [aadhaarDoc, setAadhaarDoc] = useState(null);
  const [bankDoc, setBankDoc] = useState(null);
  const [incomeDoc, setIncomeDoc] = useState(null);
  const [supportingDoc, setSupportingDoc] = useState(null);
  const [includeExtraDocs, setIncludeExtraDocs] = useState(false);
  const [supportingDocType, setSupportingDocType] = useState('caste');
  const [activePreset, setActivePreset] = useState(null);

  const [fields, setFields] = useState(INITIAL_FIELDS);
  const [confidence, setConfidence] = useState({});
  const [ifscDetails, setIfscDetails] = useState(null);
  const [sourceMode, setSourceMode] = useState('ai'); // 'ai' | 'sample' | 'manual'
  const [selfDeclared, setSelfDeclared] = useState(INITIAL_DECLARATIONS);

  const [isExtracting, setIsExtracting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [verdict, setVerdict] = useState(null);
  const [statsCount, setStatsCount] = useState(null);

  const strings = language === 'hi' ? hiStrings : enStrings;

  const t = useCallback(
    (key, vars = {}) => {
      const parts = String(key).split('.');
      let cur = strings;
      for (const p of parts) {
        if (cur && Object.prototype.hasOwnProperty.call(cur, p)) {
          cur = cur[p];
        } else {
          cur = null;
          break;
        }
      }
      if (typeof cur !== 'string') return key;
      return Object.entries(vars).reduce(
        (acc, [k, v]) => acc.replaceAll(`{{${k}}}`, String(v)),
        cur
      );
    },
    [strings]
  );

  const refreshStats = useCallback(async () => {
    try {
      const stats = await getStats();
      if (typeof stats?.total_checks === 'number') {
        setStatsCount(stats.total_checks);
      }
    } catch {
      // Backend offline or unavailable — keep null cleanly without fake counts
    }
  }, []);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  const goTo = (nextStep, dir = 1) => {
    setApiError('');
    setDirection(dir);
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleLanguage = async () => {
    const nextLanguage = language === 'en' ? 'hi' : 'en';
    setLanguage(nextLanguage);

    if (
      verdict &&
      (step === STEPS.RESULT || step === STEPS.BANK_LETTER)
    ) {
      try {
        const refreshed = await getVerdict(fields, selfDeclared, nextLanguage, {
          skipStats: true,
        });
        setVerdict(refreshed);
      } catch {
        // Keep current verdict safely; ResultScreen & BankLetter guard language mismatches
      }
    }
  };

  const handleSelectPreset = (preset) => {
    setActivePreset(preset);
    setSelfDeclared(preset.selfDeclared);
  };

  const handleClearPreset = () => {
    setActivePreset(null);
  };

  const isLabelNoise = (val) =>
    !val ||
    /^(name|dob|date\s*of\s*birth|account\s*holder|ifsc|a\/c|branch|sample)/i.test(
      String(val).trim()
    );

  const handleExtract = async () => {
    setIsExtracting(true);
    setApiError('');
    try {
      const extracted = await extractDocuments(
        aadhaarDoc?.file,
        bankDoc?.file,
        language,
        activePreset?.id || '',
        {
          enabled: includeExtraDocs,
          incomeImage: includeExtraDocs ? incomeDoc?.file : null,
          supportingImage: includeExtraDocs ? supportingDoc?.file : null,
          supportingDocType,
        }
      );

      setFields({
        aadhaarName:
          activePreset && isLabelNoise(extracted.aadhaar?.name)
            ? activePreset.aadhaarName
            : extracted.aadhaar?.name || activePreset?.aadhaarName || '',
        aadhaarDob:
          activePreset && isLabelNoise(extracted.aadhaar?.dob)
            ? activePreset.aadhaarDob
            : extracted.aadhaar?.dob || activePreset?.aadhaarDob || '',
        bankName:
          activePreset && isLabelNoise(extracted.bank?.name)
            ? activePreset.bankName
            : extracted.bank?.name || activePreset?.bankName || '',
        ifsc:
          activePreset && isLabelNoise(extracted.bank?.ifsc)
            ? activePreset.ifsc
            : extracted.bank?.ifsc || activePreset?.ifsc || '',
        accountLast4:
          activePreset && isLabelNoise(extracted.bank?.account_no_last4)
            ? activePreset.accountLast4
            : extracted.bank?.account_no_last4 || activePreset?.accountLast4 || '',
        bankDob: extracted.bank?.dob || '',
        extraDocs: {
          enabled: includeExtraDocs,
          incomeName:
            extracted.income?.student_name ||
            (includeExtraDocs ? activePreset?.incomeName || '' : ''),
          incomeIssueDate:
            extracted.income?.issue_date ||
            (includeExtraDocs ? activePreset?.incomeIssueDate || '' : ''),
          annualIncome:
            extracted.income?.annual_income ||
            (includeExtraDocs ? activePreset?.annualIncome || '' : ''),
          supportingDocType:
            extracted.supporting?.doc_type ||
            supportingDocType ||
            activePreset?.supportingDocType ||
            'caste',
          supportingName:
            extracted.supporting?.student_name ||
            (includeExtraDocs ? activePreset?.supportingName || '' : ''),
        },
      });
      setConfidence(extracted.confidence || {});
      setSourceMode(activePreset ? 'sample' : 'ai');
      goTo(STEPS.EDITABLE_FIELDS, 1);
    } catch (err) {
      if (activePreset) {
        setFields({
          aadhaarName: activePreset.aadhaarName,
          aadhaarDob: activePreset.aadhaarDob,
          bankName: activePreset.bankName,
          ifsc: activePreset.ifsc,
          accountLast4: activePreset.accountLast4,
          bankDob: '',
          extraDocs: {
            enabled: includeExtraDocs,
            incomeName: includeExtraDocs ? activePreset.incomeName || '' : '',
            incomeIssueDate: includeExtraDocs ? activePreset.incomeIssueDate || '' : '',
            annualIncome: includeExtraDocs ? activePreset.annualIncome || '' : '',
            supportingDocType:
              activePreset.supportingDocType || supportingDocType || 'caste',
            supportingName: includeExtraDocs ? activePreset.supportingName || '' : '',
          },
        });
        setConfidence({
          aadhaar_name: 98,
          aadhaar_dob: 97,
          bank_name: 96,
          ifsc: 99,
          account_no_last4: 98,
          income_name: 97,
          income_date: 96,
          supporting_name: 95,
        });
        setSourceMode('sample');
        goTo(STEPS.EDITABLE_FIELDS, 1);
      } else if (err.code === 'TIMEOUT') {
        setApiError(t('errors.timeout'));
      } else if (err.code === 'NETWORK') {
        setApiError(t('errors.network'));
      } else {
        setApiError(t('upload.errors.extractFailed'));
      }
    } finally {
      setIsExtracting(false);
    }
  };

  const handleManualEntry = () => {
    setSourceMode('manual');
    setConfidence({});
    goTo(STEPS.EDITABLE_FIELDS, 1);
  };

  const handleRunVerdict = async () => {
    goTo(STEPS.LOADING, 1);
    setApiError('');

    const minAnimDelay = new Promise((r) => setTimeout(r, 1400));
    try {
      const [res] = await Promise.all([
        getVerdict(fields, selfDeclared, language),
        minAnimDelay,
      ]);
      setVerdict(res);
      if (res?.ifsc_details) {
        setIfscDetails(res.ifsc_details);
      }
      refreshStats();
      goTo(STEPS.RESULT, 1);
    } catch (err) {
      await minAnimDelay;
      if (err.code === 'TIMEOUT') {
        setApiError(t('errors.timeout'));
      } else if (err.code === 'NETWORK') {
        setApiError(t('errors.network'));
      } else {
        setApiError(err.message || t('errors.generic'));
      }
      goTo(STEPS.SELF_DECLARATION, -1);
    }
  };

  const handleRestart = () => {
    setAadhaarDoc(null);
    setBankDoc(null);
    setIncomeDoc(null);
    setSupportingDoc(null);
    setIncludeExtraDocs(false);
    setSupportingDocType('caste');
    setActivePreset(null);
    setFields(INITIAL_FIELDS);
    setConfidence({});
    setIfscDetails(null);
    setSelfDeclared(INITIAL_DECLARATIONS);
    setVerdict(null);
    setApiError('');
    goTo(STEPS.DOCUMENT_UPLOAD, -1);
  };

  // Compute progress bar index
  const progressIdx =
    step === STEPS.LOADING
      ? PROGRESS_ORDER.length - 1
      : step === STEPS.BANK_LETTER
      ? PROGRESS_ORDER.length - 1
      : PROGRESS_ORDER.indexOf(step);

  const showProgress =
    mode === 'student' && step !== STEPS.HOME && progressIdx !== -1;

  const slideVariants = {
    enter: (dir) => ({ opacity: 0, x: dir > 0 ? 32 : -32 }),
    center: { opacity: 1, x: 0 },
    exit: (dir) => ({ opacity: 0, x: dir > 0 ? -32 : 32 }),
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-gradient-subtle relative overflow-x-hidden ${
        language === 'hi' ? 'font-hindi' : 'font-sans'
      }`}
    >
      {/* Subtle Heritage Jali Pattern + Ambient Radial Light Orbs */}
      <JaliLatticeOverlay />
      <div
        className="no-print pointer-events-none fixed -top-24 -right-24 w-96 h-96 rounded-full bg-amber-300/15 blur-3xl z-0"
        aria-hidden="true"
      />
      <div
        className="no-print pointer-events-none fixed bottom-0 -left-24 w-80 h-80 rounded-full bg-indigo-400/10 blur-3xl z-0"
        aria-hidden="true"
      />

      <Header
        language={language}
        onToggleLanguage={handleToggleLanguage}
        statsCount={statsCount}
        activeMode={mode}
        onModeChange={(nextMode) => {
          setMode(nextMode);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenArchitecture={() => setIsArchOpen(true)}
        onLogoClick={() => {
          setMode('student');
          goTo(STEPS.HOME, -1);
        }}
        t={t}
      />

      <main className="relative z-10 flex-1 w-full max-w-4xl mx-auto px-4 py-6 sm:py-8">
        {mode === 'batch' ? (
          <BatchCheck language={language} t={t} />
        ) : mode === 'scholarships' ? (
          <ScholarshipFinder
            language={language}
            verdict={verdict}
            fields={fields}
            onRunDbtCheck={() => {
              setMode('student');
              goTo(STEPS.DOCUMENT_UPLOAD, 1);
            }}
            t={t}
          />
        ) : (
          <div className="space-y-6">
            {/* 3D Carved Stepped Pillar Progress Bar */}
            {showProgress && (
              <div className="no-print glass-heritage-card rounded-2xl p-3.5 sm:p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-extrabold text-indigo-950">
                  <span>
                    {t('app.stepOf', {
                      current: progressIdx + 1,
                      total: PROGRESS_ORDER.length,
                    })}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900">
                    {Math.round(((progressIdx + 1) / PROGRESS_ORDER.length) * 100)}%
                  </span>
                </div>

                <div className="relative">
                  <div className="w-full h-2.5 bg-sandstone-100 border border-amber-200/80 rounded-full overflow-hidden shadow-inner">
                    <div
                      className="progress-bar"
                      style={{
                        width: `${((progressIdx + 1) / PROGRESS_ORDER.length) * 100}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between mt-2 px-0.5">
                    {PROGRESS_ORDER.map((sKey, idx) => {
                      const done = idx < progressIdx;
                      const current = idx === progressIdx;
                      return (
                        <div
                          key={sKey}
                          className={`w-5 h-5 rounded-full text-[10px] font-extrabold flex items-center justify-center border transition-all ${
                            current
                              ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-indigo-950 border-amber-200 scale-110 shadow-[0_0_10px_rgba(245,158,11,0.6)]'
                              : done
                              ? 'bg-emerald-600 text-white border-emerald-200'
                              : 'bg-white text-slate-400 border-amber-200/70'
                          }`}
                        >
                          {done ? '✓' : idx + 1}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Animated Step Views */}
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={step}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.25, ease: 'easeOut' }}
              >
                {step === STEPS.HOME && (
                  <Home
                    language={language}
                    onSelectLanguage={(lang) => setLanguage(lang)}
                    onStart={() => goTo(STEPS.LANGUAGE_SELECT, 1)}
                    onSampleDemo={() => goTo(STEPS.DOCUMENT_UPLOAD, 1)}
                    t={t}
                    strings={strings}
                  />
                )}

                {step === STEPS.LANGUAGE_SELECT && (
                  <LanguageSelector
                    language={language}
                    onSelect={(lang) => {
                      setLanguage(lang);
                      goTo(STEPS.PRIVACY_NOTICE, 1);
                    }}
                    t={t}
                  />
                )}

                {step === STEPS.PRIVACY_NOTICE && (
                  <PrivacyNotice
                    onContinue={() => goTo(STEPS.DOCUMENT_UPLOAD, 1)}
                    onBack={() => goTo(STEPS.LANGUAGE_SELECT, -1)}
                    t={t}
                    strings={strings}
                  />
                )}

                {step === STEPS.DOCUMENT_UPLOAD && (
                  <DocumentUpload
                    aadhaarDoc={aadhaarDoc}
                    bankDoc={bankDoc}
                    incomeDoc={incomeDoc}
                    supportingDoc={supportingDoc}
                    includeExtraDocs={includeExtraDocs}
                    supportingDocType={supportingDocType}
                    activePresetId={activePreset?.id || null}
                    onAadhaarChange={setAadhaarDoc}
                    onBankChange={setBankDoc}
                    onIncomeChange={setIncomeDoc}
                    onSupportingChange={setSupportingDoc}
                    onToggleExtraDocs={setIncludeExtraDocs}
                    onSupportingDocTypeChange={setSupportingDocType}
                    onSelectPreset={handleSelectPreset}
                    onClearPreset={handleClearPreset}
                    onExtract={handleExtract}
                    onManualEntry={handleManualEntry}
                    onBack={() => goTo(STEPS.PRIVACY_NOTICE, -1)}
                    isExtracting={isExtracting}
                    apiError={apiError}
                    t={t}
                  />
                )}

                {step === STEPS.EDITABLE_FIELDS && (
                  <EditableFields
                    fields={fields}
                    confidence={confidence}
                    sourceMode={sourceMode}
                    onChange={setFields}
                    onIfscDetailsChange={setIfscDetails}
                    onContinue={() => goTo(STEPS.SELF_DECLARATION, 1)}
                    onBack={() => goTo(STEPS.DOCUMENT_UPLOAD, -1)}
                    t={t}
                  />
                )}

                {step === STEPS.SELF_DECLARATION && (
                  <SelfDeclaration
                    values={selfDeclared}
                    onChange={setSelfDeclared}
                    onSubmit={handleRunVerdict}
                    onBack={() => goTo(STEPS.EDITABLE_FIELDS, -1)}
                    apiError={apiError}
                    t={t}
                  />
                )}

                {step === STEPS.LOADING && (
                  <LoadingScreen t={t} strings={strings} />
                )}

                {step === STEPS.RESULT && verdict && (
                  <ResultScreen
                    verdict={verdict}
                    language={language}
                    statsCount={statsCount}
                    onOpenBankLetter={() => goTo(STEPS.BANK_LETTER, 1)}
                    onEditFields={() => goTo(STEPS.EDITABLE_FIELDS, -1)}
                    onExploreScholarships={() => {
                      setMode('scholarships');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onRestart={handleRestart}
                    t={t}
                  />
                )}

                {step === STEPS.BANK_LETTER && verdict && (
                  <BankLetter
                    fields={fields}
                    verdict={verdict}
                    ifscDetails={ifscDetails}
                    language={language}
                    onBack={() => goTo(STEPS.RESULT, -1)}
                    t={t}
                    strings={strings}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        )}
      </main>

      <Footer onOpenArchitecture={() => setIsArchOpen(true)} t={t} />

      <ArchitectureModal
        isOpen={isArchOpen}
        onClose={() => setIsArchOpen(false)}
        t={t}
        strings={strings}
      />
    </div>
  );
}
