import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FiCreditCard,
  FiBookOpen,
  FiArrowLeft,
  FiArrowRight,
  FiAlertCircle,
  FiAlertTriangle,
  FiCheckCircle,
  FiCpu,
  FiMapPin,
  FiFileText,
  FiPlusCircle,
} from 'react-icons/fi';
import {
  getBankNameFromIfsc,
  lookupIfsc,
  previewNameMatch,
} from '../utils/api';

const IFSC_VALID_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;

function ConfidenceBadge({ level, t }) {
  if (level === undefined || level === null || level === '') return null;
  const normalized = String(level).toLowerCase();
  const numeric = Number(level);
  const pct = !Number.isNaN(numeric) ? (numeric <= 1 ? numeric * 100 : numeric) : null;

  let styles = 'bg-amber-100 text-amber-800 border-amber-300';
  let dot = 'bg-amber-500';
  let label = t('fields.confidence.medium');

  if (normalized === 'high' || (pct !== null && pct >= 90)) {
    styles = 'bg-emerald-100 text-emerald-800 border-emerald-300';
    dot = 'bg-emerald-500';
    label = t('fields.confidence.high');
  } else if (normalized === 'low' || (pct !== null && pct > 0 && pct < 70)) {
    styles = 'bg-red-100 text-red-800 border-red-300';
    dot = 'bg-red-500';
    label = t('fields.confidence.low');
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold border ${styles}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
      {pct !== null && pct > 0 ? ` (${Math.round(pct)}%)` : ''}
    </span>
  );
}

function FieldBox({
  id,
  label,
  value,
  onChange,
  placeholder,
  confidence,
  badgeText,
  error,
  maxLength,
  uppercase = false,
  extraHint,
  t,
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <label htmlFor={id} className="text-sm font-bold text-indigo-950">
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          {confidence && <ConfidenceBadge level={confidence} t={t} />}
        </div>
      </div>

      <input
        id={id}
        type="text"
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) =>
          onChange(uppercase ? e.target.value.toUpperCase() : e.target.value)
        }
        className={`w-full px-4 py-3 min-h-[48px] rounded-xl border-2 text-base font-semibold bg-white/85 focus:bg-white focus:outline-none focus:ring-2 shadow-inner transition-all ${
          error
            ? 'border-red-400 focus:ring-red-200'
            : 'border-amber-200/80 focus:border-amber-500 focus:ring-amber-200/70'
        }`}
      />

      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="inline-flex items-center gap-1 text-[11px] text-indigo-700 font-semibold">
          <FiCpu className="w-3 h-3 text-amber-700" />
          {badgeText}
        </span>
        {extraHint && (
          <span className="text-[11px] font-bold text-emerald-700">{extraHint}</span>
        )}
      </div>

      {error && (
        <p className="text-xs text-red-600 font-semibold flex items-center gap-1">
          <FiAlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export default function EditableFields({
  fields,
  confidence,
  sourceMode,
  onChange,
  onIfscDetailsChange,
  onContinue,
  onBack,
  t,
}) {
  const [errors, setErrors] = useState({});
  const [ifscLookup, setIfscLookup] = useState({
    loading: false,
    code: '',
    data: null,
  });

  const cleanIfsc = (fields.ifsc || '').trim().toUpperCase();

  useEffect(() => {
    if (!IFSC_VALID_RE.test(cleanIfsc)) {
      setIfscLookup({ loading: false, code: '', data: null });
      onIfscDetailsChange?.(null);
      return;
    }

    let cancelled = false;
    setIfscLookup((prev) => ({ ...prev, loading: true, code: cleanIfsc }));

    const timer = setTimeout(async () => {
      const res = await lookupIfsc(cleanIfsc);
      if (cancelled) return;
      setIfscLookup({ loading: false, code: cleanIfsc, data: res });
      if (res && res.branch_verified) {
        onIfscDetailsChange?.({
          bank_name: res.bank_name,
          branch: res.branch,
          city: res.city,
          state: res.state,
          address: res.address,
          neft: res.neft,
          rtgs: res.rtgs,
          imps: res.imps,
          upi: res.upi,
          branch_verified: true,
        });
      } else {
        onIfscDetailsChange?.(null);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cleanIfsc]);

  const badgeText =
    sourceMode === 'sample'
      ? t('fields.sampleBadge')
      : sourceMode === 'manual'
      ? t('fields.manualBadge')
      : t('fields.aiBadge');

  const updateField = (key, val) => {
    setErrors((prev) => ({ ...prev, [key]: '' }));
    onChange({ ...fields, [key]: val });
  };

  const extraDocs = fields.extraDocs || {
    enabled: false,
    incomeName: '',
    incomeIssueDate: '',
    annualIncome: '',
    supportingDocType: 'caste',
    supportingName: '',
  };

  const updateExtraField = (key, val) => {
    onChange({
      ...fields,
      extraDocs: {
        ...extraDocs,
        [key]: val,
      },
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!fields.aadhaarName?.trim()) {
      nextErrors.aadhaarName = t('fields.validation.aadhaarNameRequired');
    }
    if (!fields.bankName?.trim()) {
      nextErrors.bankName = t('fields.validation.bankNameRequired');
    }
    if (!fields.ifsc?.trim()) {
      nextErrors.ifsc = t('fields.validation.ifscRequired');
    }
    if (!fields.accountLast4?.trim()) {
      nextErrors.accountLast4 = t('fields.validation.accountRequired');
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    onContinue();
  };

  const derivedBank =
    cleanIfsc.length >= 4 ? getBankNameFromIfsc(cleanIfsc) : '';

  const namePreview = useMemo(
    () => previewNameMatch(fields.aadhaarName, fields.bankName),
    [fields.aadhaarName, fields.bankName]
  );

  const previewStyles = {
    empty: 'glass-heritage-card border-amber-200 text-slate-700',
    exact: 'bg-emerald-50/90 border-emerald-300 text-emerald-950 shadow-sm',
    variant: 'bg-amber-50/90 border-amber-300 text-amber-950 shadow-sm',
    mismatch: 'bg-red-50/90 border-red-300 text-red-950 shadow-sm',
  }[namePreview.status];

  const PreviewIcon =
    namePreview.status === 'exact'
      ? FiCheckCircle
      : namePreview.status === 'variant'
      ? FiAlertTriangle
      : namePreview.status === 'mismatch'
      ? FiAlertCircle
      : FiCpu;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="font-display text-2xl font-extrabold text-indigo-950">
          {t('fields.title')}
        </h2>
        <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
          {t('fields.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Aadhaar Details */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-heritage-card carved-corner-frame rounded-3xl p-5 space-y-4"
        >
          <div className="flex items-center gap-3 pb-3 border-b border-amber-200/70">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-700 to-indigo-950 text-amber-200 border border-amber-300/60 flex items-center justify-center shadow-md">
              <FiCreditCard className="w-4 h-4" />
            </div>
            <h3 className="font-extrabold text-indigo-950 text-base">
              {t('fields.aadhaarCardTitle')}
            </h3>
          </div>

          <FieldBox
            id="aadhaarName"
            label={t('fields.aadhaarName')}
            value={fields.aadhaarName}
            onChange={(v) => updateField('aadhaarName', v)}
            placeholder={t('fields.aadhaarNamePlaceholder')}
            confidence={confidence?.aadhaar_name}
            badgeText={badgeText}
            error={errors.aadhaarName}
            t={t}
          />

          <FieldBox
            id="aadhaarDob"
            label={t('fields.aadhaarDob')}
            value={fields.aadhaarDob}
            onChange={(v) => updateField('aadhaarDob', v)}
            placeholder={t('fields.aadhaarDobPlaceholder')}
            confidence={confidence?.aadhaar_dob}
            badgeText={badgeText}
            maxLength={10}
            t={t}
          />
        </motion.div>

        {/* Card 2: Bank Details */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="glass-heritage-card carved-corner-frame rounded-3xl p-5 space-y-4"
        >
          <div className="flex items-center gap-3 pb-3 border-b border-amber-200/70">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white border border-emerald-200/70 flex items-center justify-center shadow-md">
              <FiBookOpen className="w-4 h-4" />
            </div>
            <h3 className="font-extrabold text-indigo-950 text-base">
              {t('fields.bankCardTitle')}
            </h3>
          </div>

          <FieldBox
            id="bankName"
            label={t('fields.bankName')}
            value={fields.bankName}
            onChange={(v) => updateField('bankName', v)}
            placeholder={t('fields.bankNamePlaceholder')}
            confidence={confidence?.bank_name}
            badgeText={badgeText}
            error={errors.bankName}
            t={t}
          />

          <div className="space-y-2">
            <FieldBox
              id="ifsc"
              label={t('fields.ifsc')}
              value={fields.ifsc}
              onChange={(v) => updateField('ifsc', v)}
              placeholder={t('fields.ifscPlaceholder')}
              confidence={confidence?.ifsc}
              badgeText={badgeText}
              error={errors.ifsc}
              maxLength={11}
              uppercase
              extraHint={
                !ifscLookup.data?.branch_verified && derivedBank
                  ? `🏦 ${derivedBank}`
                  : ''
              }
              t={t}
            />

            {/* Live Verified Bank Branch Card */}
            {IFSC_VALID_RE.test(cleanIfsc) && ifscLookup.loading && (
              <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-2 text-xs text-indigo-800 flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-indigo-300 border-t-indigo-700 rounded-full animate-spin shrink-0" />
                <span>{t('fields.ifscChecking')}</span>
              </div>
            )}

            {IFSC_VALID_RE.test(cleanIfsc) &&
              !ifscLookup.loading &&
              ifscLookup.data?.branch_verified === true && (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-3 space-y-1.5 shadow-sm">
                  <div className="flex items-start gap-2 text-xs font-bold text-emerald-950">
                    <FiCheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="uppercase text-[10px] tracking-wider text-emerald-700 block">
                        {t('fields.ifscVerifiedLabel')}
                      </span>
                      <span>
                        {ifscLookup.data.bank_name} — {ifscLookup.data.branch}
                        {ifscLookup.data.city ? `, ${ifscLookup.data.city}` : ''}
                        {ifscLookup.data.state ? `, ${ifscLookup.data.state}` : ''}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pl-6">
                    {['neft', 'rtgs', 'imps', 'upi'].map(
                      (rail) =>
                        ifscLookup.data?.[rail] && (
                          <span
                            key={rail}
                            className="px-2 py-0.5 rounded bg-white border border-emerald-200 text-[10px] font-bold uppercase text-emerald-800"
                          >
                            {rail}
                          </span>
                        )
                    )}
                  </div>
                </div>
              )}

            {IFSC_VALID_RE.test(cleanIfsc) &&
              !ifscLookup.loading &&
              ifscLookup.data?.branch_verified === false && (
                <div className="rounded-xl bg-amber-50 border border-amber-300 p-2.5 text-xs text-amber-950 flex items-start gap-2">
                  <FiAlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{t('fields.ifscNotFoundWarning')}</span>
                </div>
              )}

            {IFSC_VALID_RE.test(cleanIfsc) &&
              !ifscLookup.loading &&
              ifscLookup.data === null &&
              derivedBank && (
                <div className="rounded-xl bg-white/80 border border-amber-200 px-3 py-2 text-xs text-slate-700 flex items-center gap-2">
                  <FiMapPin className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                  <span className="font-semibold">{derivedBank}</span>
                </div>
              )}
          </div>

          <FieldBox
            id="accountLast4"
            label={t('fields.accountLast4')}
            value={fields.accountLast4}
            onChange={(v) => updateField('accountLast4', v.replace(/\s+/g, ''))}
            placeholder={t('fields.accountLast4Placeholder')}
            confidence={confidence?.account_no_last4}
            badgeText={badgeText}
            error={errors.accountLast4}
            maxLength={18}
            t={t}
          />

          <FieldBox
            id="bankDob"
            label={t('fields.bankDob')}
            value={fields.bankDob}
            onChange={(v) => updateField('bankDob', v)}
            placeholder={t('fields.bankDobPlaceholder')}
            badgeText={t('fields.manualBadge')}
            maxLength={10}
            t={t}
          />
        </motion.div>
      </div>

      {/* Live Name Comparison Preview Strip */}
      <div
        className={`rounded-2xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors ${previewStyles}`}
      >
        <div className="flex items-start sm:items-center gap-2.5">
          <PreviewIcon className="w-5 h-5 shrink-0 mt-0.5 sm:mt-0" />
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">
              {t('fields.livePreview.title')}
            </div>
            <div className="text-sm font-extrabold">
              {t(`fields.livePreview.${namePreview.status}`)}
            </div>
          </div>
        </div>
        {namePreview.status !== 'empty' && (
          <div className="text-xs font-mono font-bold px-3 py-1.5 rounded-xl bg-white/90 border border-black/10 self-start sm:self-center shadow-sm">
            {fields.aadhaarName.trim()} ↔ {fields.bankName.trim()}
          </div>
        )}
      </div>

      {/* Card 3: Optional Additional Scholarship Documents */}
      <div className="glass-heritage-card rounded-3xl p-5 space-y-4 border-2 border-indigo-200/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 text-white flex items-center justify-center shrink-0 shadow-md">
              <FiFileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-indigo-950 text-base">
                {t('fields.extraCardTitle')}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {t('fields.extraCardSubtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => updateExtraField('enabled', !extraDocs.enabled)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-extrabold border shrink-0 transition-all ${
              extraDocs.enabled
                ? 'bg-emerald-600 text-white border-emerald-400'
                : 'bg-white text-indigo-950 border-amber-300 hover:bg-amber-50'
            }`}
          >
            {extraDocs.enabled ? (
              <>
                <FiCheckCircle className="w-3.5 h-3.5" />
                <span>{t('upload.extraDocsBtnActive')}</span>
              </>
            ) : (
              <>
                <FiPlusCircle className="w-3.5 h-3.5 text-indigo-700" />
                <span>{t('upload.extraDocsBtnAdd')}</span>
              </>
            )}
          </button>
        </div>

        {extraDocs.enabled && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-amber-200/70">
            <FieldBox
              id="incomeName"
              label={t('fields.incomeName')}
              value={extraDocs.incomeName}
              onChange={(v) => updateExtraField('incomeName', v)}
              placeholder={t('fields.incomeNamePlaceholder')}
              confidence={confidence?.income_name}
              badgeText={badgeText}
              t={t}
            />

            <FieldBox
              id="incomeIssueDate"
              label={t('fields.incomeIssueDate')}
              value={extraDocs.incomeIssueDate}
              onChange={(v) => updateExtraField('incomeIssueDate', v)}
              placeholder={t('fields.incomeIssueDatePlaceholder')}
              confidence={confidence?.income_date}
              badgeText={t('fields.incomeValidityNotice')}
              maxLength={10}
              t={t}
            />

            <FieldBox
              id="annualIncome"
              label={t('fields.annualIncome')}
              value={extraDocs.annualIncome}
              onChange={(v) => updateExtraField('annualIncome', v.replace(/[^\d]/g, ''))}
              placeholder={t('fields.annualIncomePlaceholder')}
              badgeText={badgeText}
              maxLength={9}
              t={t}
            />

            <div className="space-y-2">
              <div className="space-y-1">
                <label className="text-sm font-bold text-indigo-950">
                  {t('fields.supportingDocType')}
                </label>
                <select
                  value={extraDocs.supportingDocType || 'caste'}
                  onChange={(e) => updateExtraField('supportingDocType', e.target.value)}
                  className="w-full px-3 py-2.5 min-h-[44px] rounded-xl border-2 border-amber-200/80 bg-white text-sm font-semibold text-indigo-950 focus:outline-none focus:border-amber-500"
                >
                  <option value="caste">{t('upload.supportingTypes.caste')}</option>
                  <option value="ews">{t('upload.supportingTypes.ews')}</option>
                  <option value="domicile">{t('upload.supportingTypes.domicile')}</option>
                  <option value="bonafide">{t('upload.supportingTypes.bonafide')}</option>
                </select>
              </div>

              <FieldBox
                id="supportingName"
                label={t('fields.supportingName')}
                value={extraDocs.supportingName}
                onChange={(v) => updateExtraField('supportingName', v)}
                placeholder={t('fields.supportingNamePlaceholder')}
                confidence={confidence?.supporting_name}
                badgeText={badgeText}
                t={t}
              />
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex flex-col-reverse sm:flex-row items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl border-2 border-amber-200 bg-white/90 text-indigo-950 font-bold hover:bg-amber-50 active:translate-y-0.5 transition-all"
        >
          <FiArrowLeft className="w-4 h-4" />
          <span>{t('app.back')}</span>
        </button>

        <button
          type="submit"
          className="btn-3d-indigo w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[54px] rounded-2xl font-extrabold text-base"
        >
          <span>{t('fields.continueBtn')}</span>
          <FiArrowRight className="w-5 h-5" />
        </button>
      </div>
    </form>
  );
}
