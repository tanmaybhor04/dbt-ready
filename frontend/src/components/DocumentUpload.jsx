import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiCamera,
  FiImage,
  FiTrash2,
  FiCheckCircle,
  FiAlertCircle,
  FiArrowLeft,
  FiArrowRight,
  FiCreditCard,
  FiBookOpen,
  FiZap,
  FiEdit3,
  FiPlusCircle,
  FiFileText,
  FiAward,
} from 'react-icons/fi';

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB

const SAMPLE_PRESETS = [
  {
    id: 'red',
    labelKey: 'upload.sampleRed',
    badgeClass:
      'bg-gradient-to-b from-red-50 to-red-100 text-red-900 border-red-300 shadow-[0_3px_0_#fca5a5] hover:brightness-[0.98]',
    dotClass: 'bg-red-500',
    aadhaarName: 'ANITA KUMARI DEVI',
    aadhaarDob: '22/11/2001',
    bankName: 'SURESH PRASAD',
    ifsc: 'PUNB0123400',
    accountLast4: '9013',
    bankBranch: 'Punjab National Bank - Sample Branch',
    incomeName: 'ANITA KUMARI',
    annualIncome: '210000',
    incomeIssueDate: '05/03/2024',
    certificateNo: 'INC/UP/2024/11902',
    supportingDocType: 'domicile',
    supportingName: 'ANITA SURESH',
    supportingMeta: 'Domicile Certificate • Uttar Pradesh',
    selfDeclared: {
      own_name: 'yes',
      active_12m: 'yes',
      aadhaar_seeded: 'no',
      mobile_linked: 'yes',
    },
  },
  {
    id: 'amber',
    labelKey: 'upload.sampleAmber',
    badgeClass:
      'bg-gradient-to-b from-amber-50 to-amber-100 text-amber-950 border-amber-300 shadow-[0_3px_0_#fcd34d] hover:brightness-[0.98]',
    dotClass: 'bg-amber-500',
    aadhaarName: 'RAHUL KUMAR',
    aadhaarDob: '15/08/2002',
    bankName: 'R. KUMAR',
    ifsc: 'HDFC0002345',
    accountLast4: '4521',
    bankBranch: 'HDFC Bank - Sample Branch',
    incomeName: 'RAHUL KUMAR',
    annualIncome: '240000',
    incomeIssueDate: '10/01/2026',
    certificateNo: 'INC/BR/2026/44109',
    supportingDocType: 'caste',
    supportingName: 'R. KUMAR',
    supportingMeta: 'Category: OBC Non-Creamy Layer',
    selfDeclared: {
      own_name: 'yes',
      active_12m: 'yes',
      aadhaar_seeded: 'unknown',
      mobile_linked: 'yes',
    },
  },
  {
    id: 'green',
    labelKey: 'upload.sampleGreen',
    badgeClass:
      'bg-gradient-to-b from-emerald-50 to-emerald-100 text-emerald-950 border-emerald-300 shadow-[0_3px_0_#6ee7b7] hover:brightness-[0.98]',
    dotClass: 'bg-emerald-500',
    aadhaarName: 'PRIYA SHARMA',
    aadhaarDob: '14/05/2003',
    bankName: 'SMT PRIYA SHARMA',
    ifsc: 'SBIN0001109',
    accountLast4: '7842',
    bankBranch: 'State Bank of India - IIT Powai, Mumbai',
    incomeName: 'PRIYA SHARMA',
    annualIncome: '180000',
    incomeIssueDate: '15/06/2026',
    certificateNo: 'INC/MH/2026/88412',
    supportingDocType: 'bonafide',
    supportingName: 'PRIYA SHARMA',
    supportingMeta: 'College Bonafide • B.Tech Year 2',
    selfDeclared: {
      own_name: 'yes',
      active_12m: 'yes',
      aadhaar_seeded: 'yes',
      mobile_linked: 'yes',
    },
  },
];

/**
 * Render crisp synthetic dummy Aadhaar & Passbook card images via Canvas
 * so judges can preview realistic document images without uploading personal IDs.
 */
function renderDummyDocumentDataUrl(type, preset) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 400;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = type === 'aadhaar' ? '#f8fafc' : '#f0f9ff';
  ctx.fillRect(0, 0, 640, 400);

  // Outer Card Border
  ctx.strokeStyle = type === 'aadhaar' ? '#cbd5e1' : '#93c5fd';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 616, 376);

  if (type === 'aadhaar') {
    ctx.fillStyle = '#f97316';
    ctx.fillRect(14, 14, 612, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(14, 32, 612, 22);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(14, 54, 612, 18);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText('SAMPLE DUMMY AADHAAR CARD', 32, 102);

    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(36, 126, 128, 152);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 126, 128, 152);
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.fillText('DUMMY', 74, 198);
    ctx.fillText('PHOTO', 74, 218);

    // Single-line Label: Value format for reliable Textract OCR
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText('Name: ' + preset.aadhaarName, 186, 174);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 19px Inter, sans-serif';
    ctx.fillText('DOB: ' + preset.aadhaarDob, 186, 224);

    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(186, 266, 390, 44);
    ctx.strokeStyle = '#f59e0b';
    ctx.strokeRect(186, 266, 390, 44);
    ctx.fillStyle = '#92400e';
    ctx.font = 'bold 19px monospace';
    ctx.fillText('XXXX XXXX 0000 (MASKED)', 202, 295);
  } else if (type === 'bank') {
    ctx.fillStyle = '#312e81';
    ctx.fillRect(14, 14, 612, 68);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px Inter, sans-serif';
    ctx.fillText('SAMPLE DUMMY BANK PASSBOOK', 32, 54);

    ctx.fillStyle = '#475569';
    ctx.font = '15px Inter, sans-serif';
    ctx.fillText('Branch: ' + preset.bankBranch, 36, 118);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText('Account Holder Name: ' + preset.bankName, 36, 172);

    ctx.fillStyle = '#1e1b4b';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('IFSC: ' + preset.ifsc, 36, 228);

    ctx.fillStyle = '#1e1b4b';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('A/C No: XXXXXX' + preset.accountLast4, 36, 278);
  } else if (type === 'income') {
    ctx.fillStyle = '#065f46';
    ctx.fillRect(14, 14, 612, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText('SAMPLE INCOME CERTIFICATE', 32, 52);

    ctx.fillStyle = '#475569';
    ctx.font = '15px monospace';
    ctx.fillText('Certificate No: ' + (preset.certificateNo || 'INC/2026/001'), 36, 118);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText('Name: ' + (preset.incomeName || preset.aadhaarName), 36, 170);
    ctx.fillText('Annual Income: Rs. ' + (preset.annualIncome || '180000'), 36, 222);

    ctx.fillStyle = '#1e1b4b';
    ctx.font = 'bold 19px monospace';
    ctx.fillText('Issue Date: ' + (preset.incomeIssueDate || '15/06/2026'), 36, 274);
  } else if (type === 'supporting') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(14, 14, 612, 64);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText('SAMPLE SUPPORTING CERTIFICATE', 32, 52);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px Inter, sans-serif';
    ctx.fillText('Name: ' + (preset.supportingName || preset.aadhaarName), 36, 158);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 17px Inter, sans-serif';
    ctx.fillText(preset.supportingMeta || 'Verified Caste / Bonafide Record', 36, 218);
  }

  ctx.fillStyle = 'rgba(49, 46, 129, 0.12)';
  ctx.fillRect(36, 338, 568, 34);
  ctx.fillStyle = '#312e81';
  ctx.font = 'bold 13px Inter, sans-serif';
  ctx.fillText('SAMPLE DUMMY DATA — SYNTHETIC PREVIEW FOR DEMO', 122, 360);

  return canvas.toDataURL('image/png');
}

function MaskGuideBox({ t }) {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-amber-50 via-sandstone-50 to-amber-100/70 border border-amber-300/80 p-3 space-y-2 shadow-inner">
      <div className="text-[11px] font-extrabold text-amber-950 flex items-center gap-1.5">
        <span>🙈</span>
        <span>{t('upload.maskGuideTitle')}</span>
      </div>
      <div
        className="rounded-xl bg-white/95 border border-amber-300 p-2.5 flex items-center gap-2.5 shadow-[0_8px_16px_-6px_rgba(180,83,9,0.22)]"
        style={{ transform: 'perspective(600px) rotateX(2deg)' }}
      >
        <div className="w-9 h-11 rounded-lg bg-gradient-to-b from-slate-100 to-slate-200 border border-slate-300 shrink-0 flex items-center justify-center text-[9px] font-extrabold text-slate-500 shadow-inner">
          PHOTO
        </div>
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5">
            <span>✓</span>
            <span className="truncate">{t('upload.maskGuideName')}</span>
          </div>
          <div className="flex items-center justify-between gap-1 text-[10px] font-extrabold text-white bg-gradient-to-r from-red-600 via-amber-600 to-red-600 rounded px-2 py-1 shadow-md border border-amber-200/40">
            <span className="font-mono tracking-wider opacity-95">XXXX XXXX XXXX</span>
            <span className="text-[9px] uppercase bg-black/25 px-1.5 py-0.5 rounded shrink-0">
              {t('upload.maskGuideUid')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function UploadCard({
  title,
  hint,
  icon: Icon,
  docState,
  onFileSelected,
  onRemove,
  errorText,
  showMaskGuide = false,
  isScanning = false,
  t,
}) {
  const galleryInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <div className="glass-heritage-card carved-corner-frame rounded-3xl p-4 sm:p-5 flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-700 to-indigo-950 text-amber-200 border border-amber-300/50 flex items-center justify-center shrink-0 shadow-md">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-indigo-950 text-base">{title}</h3>
            <p className="text-xs text-slate-600 mt-0.5">{hint}</p>
          </div>
        </div>

        {showMaskGuide && <MaskGuideBox t={t} />}
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFileSelected(f);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFileSelected(f);
          e.target.value = '';
        }}
      />

      <AnimatePresence mode="wait">
        {docState?.previewUrl ? (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="space-y-3"
          >
            <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-300 bg-slate-900/5 aspect-[16/10] shadow-inner">
              <img
                src={docState.previewUrl}
                alt={title}
                className="w-full h-full object-contain bg-sandstone-50"
              />
              {isScanning && (
                <div className="absolute inset-0 bg-indigo-950/25 pointer-events-none">
                  <motion.div
                    initial={{ top: '6%' }}
                    animate={{ top: ['6%', '88%', '6%'] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute left-2 right-2 h-1.5 rounded-full bg-gradient-to-r from-indigo-400 via-amber-300 to-emerald-400 shadow-[0_0_16px_rgba(251,191,36,0.95)]"
                  />
                </div>
              )}
              <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 border border-emerald-200/70 text-white text-xs font-bold shadow">
                <FiCheckCircle className="w-3.5 h-3.5" />
                {docState.isSample
                  ? t('upload.sampleBannerBadge')
                  : t('upload.readyBadge')}
              </span>
            </div>

            <button
              type="button"
              onClick={onRemove}
              disabled={isScanning}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[48px] rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 active:translate-y-0.5 disabled:opacity-50 text-red-700 font-bold text-sm shadow-[0_2px_0_#fecaca] transition-all"
            >
              <FiTrash2 className="w-4 h-4" />
              <span>{t('upload.retake')}</span>
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="dropzone"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => galleryInputRef.current?.click()}
            className={`drop-zone flex flex-col items-center justify-center min-h-[195px] space-y-3 ${
              isDragging ? 'drag-over' : ''
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-100 to-amber-200 border border-amber-300 text-indigo-900 flex items-center justify-center shadow-sm">
              <FiCamera className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-indigo-950">
                {t('upload.tapToUpload')}
              </p>
              <p className="text-xs text-slate-500">{t('upload.cameraOrGallery')}</p>
            </div>

            {/* Dedicated 48px Camera & Gallery buttons */}
            <div
              className="flex items-center gap-2.5 w-full pt-1"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="btn-3d-indigo flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[48px] rounded-xl text-xs sm:text-sm font-bold"
              >
                <FiCamera className="w-4 h-4" />
                <span>{t('upload.takePhoto')}</span>
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[48px] rounded-xl bg-white hover:bg-amber-50 active:translate-y-0.5 text-indigo-950 border border-amber-300 text-xs sm:text-sm font-bold shadow-[0_3px_0_#fde68a] transition-all"
              >
                <FiImage className="w-4 h-4 text-amber-700" />
                <span>{t('upload.chooseFile')}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {errorText && (
        <p className="text-xs font-semibold text-red-700 flex items-center gap-1.5 bg-red-50 p-2.5 rounded-xl border border-red-200">
          <FiAlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorText}</span>
        </p>
      )}
    </div>
  );
}

export default function DocumentUpload({
  aadhaarDoc,
  bankDoc,
  incomeDoc,
  supportingDoc,
  includeExtraDocs,
  supportingDocType,
  activePresetId,
  onAadhaarChange,
  onBankChange,
  onIncomeChange,
  onSupportingChange,
  onToggleExtraDocs,
  onSupportingDocTypeChange,
  onSelectPreset,
  onClearPreset,
  onExtract,
  onManualEntry,
  onBack,
  isExtracting,
  apiError,
  t,
}) {
  const [localError, setLocalError] = useState({
    aadhaar: '',
    bank: '',
    income: '',
    supporting: '',
    form: '',
  });

  const validateAndLoadFile = (which, file) => {
    setLocalError((prev) => ({ ...prev, [which]: '', form: '' }));

    if (!file.type.startsWith('image/')) {
      setLocalError((prev) => ({
        ...prev,
        [which]: t('upload.errors.invalidType'),
      }));
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      setLocalError((prev) => ({
        ...prev,
        [which]: t('upload.errors.fileTooLarge', { size: sizeMb }),
      }));
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    if (which === 'aadhaar') {
      onClearPreset();
      onAadhaarChange({ file, previewUrl, isSample: false });
    } else if (which === 'bank') {
      onClearPreset();
      onBankChange({ file, previewUrl, isSample: false });
    } else if (which === 'income') {
      onIncomeChange?.({ file, previewUrl, isSample: false });
    } else if (which === 'supporting') {
      onSupportingChange?.({ file, previewUrl, isSample: false });
    }
  };

  const handleLoadSamplePreset = (preset) => {
    setLocalError({ aadhaar: '', bank: '', income: '', supporting: '', form: '' });
    const aadhaarPreview = renderDummyDocumentDataUrl('aadhaar', preset);
    const bankPreview = renderDummyDocumentDataUrl('bank', preset);
    const incomePreview = renderDummyDocumentDataUrl('income', preset);
    const supportingPreview = renderDummyDocumentDataUrl('supporting', preset);

    onAadhaarChange({ file: aadhaarPreview, previewUrl: aadhaarPreview, isSample: true });
    onBankChange({ file: bankPreview, previewUrl: bankPreview, isSample: true });
    onIncomeChange?.({ file: incomePreview, previewUrl: incomePreview, isSample: true });
    onSupportingChange?.({
      file: supportingPreview,
      previewUrl: supportingPreview,
      isSample: true,
    });
    if (preset.supportingDocType) {
      onSupportingDocTypeChange?.(preset.supportingDocType);
    }
    onSelectPreset(preset);
  };

  const handleContinueClick = () => {
    if (!aadhaarDoc?.previewUrl || !bankDoc?.previewUrl) {
      setLocalError((prev) => ({
        ...prev,
        form: t('upload.errors.bothRequired'),
      }));
      return;
    }
    setLocalError({ aadhaar: '', bank: '', income: '', supporting: '', form: '' });
    onExtract();
  };

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="font-display text-2xl font-extrabold text-indigo-950">
          {t('upload.title')}
        </h2>
        <p className="text-sm sm:text-base text-slate-600">{t('upload.subtitle')}</p>
      </div>

      {/* One-Click Sample Dummy Documents Bar (3D Pill Chips) */}
      <div className="glass-heritage-card rounded-3xl p-4 sm:p-5 space-y-3 border-2 border-amber-300/80">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-amber-100 border border-amber-300 flex items-center justify-center">
              <FiZap className="w-4 h-4 text-amber-700 shrink-0" />
            </span>
            <span className="font-extrabold text-sm text-indigo-950">
              {t('upload.sampleBannerTitle')}
            </span>
          </div>
          <span className="px-3 py-0.5 rounded-full bg-indigo-950 text-amber-200 border border-amber-300/40 text-[11px] font-bold">
            {t('upload.sampleBannerBadge')}
          </span>
        </div>
        <p className="text-xs text-slate-600">{t('upload.sampleBannerDesc')}</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {SAMPLE_PRESETS.map((preset) => {
            const selected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleLoadSamplePreset(preset)}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[48px] rounded-xl border text-xs font-bold text-left active:translate-y-0.5 transition-all ${
                  preset.badgeClass
                } ${selected ? 'ring-2 ring-indigo-900 scale-[1.01]' : ''}`}
              >
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${preset.dotClass}`} />
                <span className="leading-snug">{t(preset.labelKey)}</span>
              </button>
            );
          })}
        </div>
        {activePresetId && (
          <p className="text-xs text-indigo-900 font-semibold bg-white/90 rounded-xl px-3 py-2 border border-amber-200">
            {t('upload.sampleActiveNotice')}
          </p>
        )}
      </div>

      {/* Two Upload Zones */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <UploadCard
          title={t('upload.aadhaarTitle')}
          hint={t('upload.aadhaarHint')}
          icon={FiCreditCard}
          docState={aadhaarDoc}
          showMaskGuide
          isScanning={isExtracting}
          onFileSelected={(f) => validateAndLoadFile('aadhaar', f)}
          onRemove={() => {
            onClearPreset();
            onAadhaarChange(null);
          }}
          errorText={localError.aadhaar}
          t={t}
        />
        <UploadCard
          title={t('upload.bankTitle')}
          hint={t('upload.bankHint')}
          icon={FiBookOpen}
          docState={bankDoc}
          isScanning={isExtracting}
          onFileSelected={(f) => validateAndLoadFile('bank', f)}
          onRemove={() => {
            onClearPreset();
            onBankChange(null);
          }}
          errorText={localError.bank}
          t={t}
        />
      </div>

      {/* Optional Multi-Document Verification Toggle (Income + Caste / EWS / Domicile / Bonafide) */}
      <div className="glass-heritage-card rounded-3xl p-4 sm:p-5 border-2 border-indigo-200/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-950 text-amber-200 border border-amber-300/40 text-[11px] font-bold">
                {t('upload.extraDocsBadge')}
              </span>
              <h3 className="font-extrabold text-indigo-950 text-sm sm:text-base">
                {t('upload.extraDocsToggleTitle')}
              </h3>
            </div>
            <p className="text-xs text-slate-600">{t('upload.extraDocsToggleSub')}</p>
          </div>

          <button
            type="button"
            onClick={() => onToggleExtraDocs?.(!includeExtraDocs)}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-extrabold shrink-0 transition-all border ${
              includeExtraDocs
                ? 'bg-emerald-600 text-white border-emerald-400 shadow-[0_3px_0_#065f46]'
                : 'bg-white text-indigo-950 border-amber-300 hover:bg-amber-50 shadow-[0_3px_0_#fde68a]'
            }`}
          >
            {includeExtraDocs ? (
              <>
                <FiCheckCircle className="w-4 h-4" />
                <span>{t('upload.extraDocsBtnActive')}</span>
              </>
            ) : (
              <>
                <FiPlusCircle className="w-4 h-4 text-indigo-700" />
                <span>{t('upload.extraDocsBtnAdd')}</span>
              </>
            )}
          </button>
        </div>

        <AnimatePresence>
          {includeExtraDocs && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden space-y-4 pt-2 border-t border-amber-200/70"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold text-indigo-950">
                  {t('upload.supportingTypeLabel')}:
                </span>
                {['caste', 'ews', 'domicile', 'bonafide'].map((typeKey) => (
                  <button
                    key={typeKey}
                    type="button"
                    onClick={() => onSupportingDocTypeChange?.(typeKey)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                      supportingDocType === typeKey
                        ? 'bg-indigo-950 text-amber-200 border-amber-300/60'
                        : 'bg-white text-indigo-950 border-amber-200 hover:bg-amber-50'
                    }`}
                  >
                    {t(`upload.supportingTypes.${typeKey}`)}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <UploadCard
                  title={t('upload.incomeTitle')}
                  hint={t('upload.incomeHint')}
                  icon={FiFileText}
                  docState={incomeDoc}
                  isScanning={isExtracting}
                  onFileSelected={(f) => validateAndLoadFile('income', f)}
                  onRemove={() => onIncomeChange?.(null)}
                  errorText={localError.income}
                  t={t}
                />
                <UploadCard
                  title={t('upload.supportingTitle')}
                  hint={t('upload.supportingHint')}
                  icon={FiAward}
                  docState={supportingDoc}
                  isScanning={isExtracting}
                  onFileSelected={(f) => validateAndLoadFile('supporting', f)}
                  onRemove={() => onSupportingChange?.(null)}
                  errorText={localError.supporting}
                  t={t}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {(localError.form || apiError) && (
        <div className="rounded-2xl bg-red-50 border-2 border-red-200 p-4 text-sm text-red-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <FiAlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <span>{apiError || localError.form}</span>
          </div>
          {apiError && (
            <button
              type="button"
              onClick={onManualEntry}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-white border border-red-300 text-red-800 font-bold text-xs hover:bg-red-100 shrink-0"
            >
              <FiEdit3 className="w-4 h-4" />
              <span>{t('upload.manualFallback')}</span>
            </button>
          )}
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex flex-col-reverse sm:flex-row items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={isExtracting}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl border-2 border-amber-200 bg-white/90 text-indigo-950 font-bold hover:bg-amber-50 active:translate-y-0.5 disabled:opacity-50 transition-all"
        >
          <FiArrowLeft className="w-4 h-4" />
          <span>{t('app.back')}</span>
        </button>

        <button
          type="button"
          onClick={onManualEntry}
          disabled={isExtracting}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3.5 min-h-[48px] rounded-xl border border-amber-300 bg-amber-50 text-indigo-950 font-bold text-sm hover:bg-amber-100 active:translate-y-0.5 shadow-[0_3px_0_#fde68a] disabled:opacity-50 transition-all"
        >
          <FiEdit3 className="w-4 h-4 text-amber-700" />
          <span>{t('upload.manualFallback')}</span>
        </button>

        <button
          type="button"
          onClick={handleContinueClick}
          disabled={isExtracting}
          className="btn-3d-indigo w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[54px] rounded-2xl font-extrabold text-base disabled:opacity-70"
        >
          {isExtracting ? (
            <>
              <span className="w-5 h-5 border-2 border-white/30 border-t-amber-300 rounded-full animate-spin" />
              <span>{t('upload.extracting')}</span>
            </>
          ) : (
            <>
              <span>{t('upload.checkBtn')}</span>
              <FiArrowRight className="w-5 h-5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
