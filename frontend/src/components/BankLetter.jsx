import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { FiArrowLeft, FiPrinter, FiCopy, FiCheck } from 'react-icons/fi';
import { getBankNameFromIfsc } from '../utils/api';
import { DbtShieldLogo3D } from './HeritageArt';

export default function BankLetter({
  fields,
  verdict,
  ifscDetails,
  language = 'en',
  onBack,
  t,
  strings,
}) {
  const [copied, setCopied] = useState(false);

  const today = new Date().toLocaleDateString(
    language === 'hi' ? 'hi-IN' : 'en-IN',
    {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }
  );

  const branchInfo = verdict?.ifsc_details || ifscDetails || {};
  const bankOrgName =
    branchInfo.bank_name || getBankNameFromIfsc(fields?.ifsc);
  const branchLocationLine = [
    branchInfo.branch,
    branchInfo.city,
    branchInfo.state,
  ]
    .filter(Boolean)
    .join(', ');

  const maskedAcc = fields?.accountLast4
    ? `XXXX${String(fields.accountLast4).slice(-4)}`
    : 'XXXXXXXX';
  const applicantName =
    fields?.aadhaarName?.trim() ||
    fields?.bankName?.trim() ||
    (language === 'hi' ? 'छात्र आवेदक' : 'Student Applicant');

  const issues = useMemo(
    () => (verdict?.checks || []).filter((c) => c.status !== 'green'),
    [verdict]
  );

  const enclosures = strings?.letter?.enclosures || [];

  const getCheckName = (check) => {
    const key = `result.checkNames.${check.id}`;
    const translated = t(key);
    return translated && translated !== key ? translated : check.label || check.id;
  };

  const getIssueSummary = (issue) => {
    if (verdict?.explanation?.lang === language && issue.found) {
      return issue.found;
    }
    return issue.reason_code || issue.status;
  };

  // Build plain-text copy from the exact same localized fields, branch location,
  // issues, and enclosures checklist rendered in the print letter view.
  const plainTextLetter = useMemo(() => {
    const issueLines =
      issues.length > 0
        ? issues
            .map((c, idx) => `${idx + 1}. ${getCheckName(c)}: ${getIssueSummary(c)}`)
            .join('\n')
        : `- ${t('letter.greenNote')}`;

    const enclosureLines =
      enclosures.length > 0
        ? ['', t('letter.enclosuresTitle'), ...enclosures.map((item) => `[ ] ${item}`)]
        : [];

    return [
      `${t('letter.dateLabel')}: ${today}`,
      '',
      t('letter.toLine'),
      t('letter.managerLine'),
      `${bankOrgName}`,
      ...(branchLocationLine ? [branchLocationLine] : []),
      `IFSC: ${fields?.ifsc || 'N/A'}`,
      '',
      `${t('letter.subjectLabel')} ${t('letter.subjectText')}`,
      '',
      t('letter.salutation'),
      '',
      t('letter.opening'),
      `- ${t('letter.aadhaarNameLabel')}: ${fields?.aadhaarName || 'N/A'}`,
      `- ${t('letter.bankNameLabel')}: ${fields?.bankName || 'N/A'}`,
      `- ${t('letter.accountLabel')}: ${maskedAcc}`,
      `- ${t('letter.ifscLabel')}: ${fields?.ifsc || 'N/A'}`,
      '',
      t('letter.purposePara'),
      issueLines,
      '',
      t('letter.closingPara'),
      ...enclosureLines,
      '',
      t('letter.thankYou'),
      '',
      t('letter.yoursFaithfully'),
      applicantName,
      t('letter.signatureLine'),
      t('letter.contactLine'),
    ].join('\n');
  }, [
    verdict,
    issues,
    today,
    bankOrgName,
    branchLocationLine,
    fields,
    maskedAcc,
    applicantName,
    enclosures,
    language,
    t,
  ]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainTextLetter);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Top Action Bar (hidden on print) */}
      <div className="no-print glass-heritage-card rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[48px] rounded-xl border-2 border-amber-200 bg-white text-indigo-950 font-bold text-sm hover:bg-amber-50 active:translate-y-0.5 transition-all"
        >
          <FiArrowLeft className="w-4 h-4" />
          <span>{t('letter.backToResult')}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[48px] rounded-xl border border-amber-300 bg-amber-50 text-indigo-950 font-bold text-sm hover:bg-amber-100 active:translate-y-0.5 shadow-[0_3px_0_#fde68a] transition-all"
          >
            {copied ? <FiCheck className="w-4 h-4 text-emerald-600" /> : <FiCopy className="w-4 h-4 text-amber-700" />}
            <span>{copied ? t('letter.copied') : t('letter.copyBtn')}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="btn-3d-indigo flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[48px] rounded-xl font-extrabold text-sm"
          >
            <FiPrinter className="w-4 h-4" />
            <span>{t('letter.printBtn')}</span>
          </button>
        </div>
      </div>

      {/* Formal Printed Letter Sheet */}
      <div className="bank-letter bg-white rounded-3xl shadow-2xl border-2 border-amber-200/80 overflow-hidden font-serif text-gray-900 leading-relaxed">
        {/* Carved Top Heritage Accent (screen only) */}
        <div className="no-print brass-filigree-strip w-full" />

        <div className="p-6 sm:p-10 space-y-5">
          {/* Screen-only Heritage Seal Header */}
          <div className="no-print flex items-center justify-between pb-3 border-b border-amber-200/70">
            <div className="flex items-center gap-2.5">
              <DbtShieldLogo3D size={36} animated={false} />
              <span className="text-xs font-sans font-extrabold uppercase tracking-wider text-indigo-900">
                {t('letter.modalTitle')}
              </span>
            </div>
            <span className="font-crest text-[11px] font-bold text-amber-800 uppercase tracking-widest">
              {t('app.title')}
            </span>
          </div>

          <div className="flex justify-between items-start gap-4 text-sm">
            <div>
              <p className="font-semibold">{t('letter.toLine')}</p>
              <p>{t('letter.managerLine')}</p>
              <p className="font-bold">{bankOrgName}</p>
              {branchLocationLine && (
                <p className="text-gray-700 font-medium">{branchLocationLine}</p>
              )}
              <p className="text-gray-600">IFSC: {fields?.ifsc || 'N/A'}</p>
            </div>
            <div className="text-right shrink-0">
              <p>
                <span className="font-semibold">{t('letter.dateLabel')}:</span> {today}
              </p>
            </div>
          </div>

          <div className="text-sm sm:text-base font-bold border-y border-gray-200 py-2.5">
            {t('letter.subjectLabel')} {t('letter.subjectText')}
          </div>

          <div className="space-y-4 text-sm sm:text-[15px]">
            <p>{t('letter.salutation')}</p>
            <p>{t('letter.opening')}</p>

            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3.5 text-sm space-y-1">
              <p>
                <span className="font-semibold">{t('letter.aadhaarNameLabel')}:</span>{' '}
                {fields?.aadhaarName || 'N/A'}
              </p>
              <p>
                <span className="font-semibold">{t('letter.bankNameLabel')}:</span>{' '}
                {fields?.bankName || 'N/A'}
              </p>
              <p>
                <span className="font-semibold">{t('letter.accountLabel')}:</span>{' '}
                {maskedAcc}
              </p>
              <p>
                <span className="font-semibold">{t('letter.ifscLabel')}:</span>{' '}
                {fields?.ifsc || 'N/A'}
              </p>
            </div>

            <p>{t('letter.purposePara')}</p>

            {issues.length > 0 ? (
              <ul className="list-disc pl-6 space-y-1.5">
                {issues.map((issue, idx) => (
                  <li key={idx}>
                    <span className="font-semibold">{getCheckName(issue)}:</span>{' '}
                    {getIssueSummary(issue)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="italic">{t('letter.greenNote')}</p>
            )}

            <p>{t('letter.closingPara')}</p>

            {/* Enclosures Checklist */}
            {enclosures.length > 0 && (
              <div className="border border-gray-200 rounded-lg p-3.5 bg-gray-50/70 text-sm space-y-1.5">
                <p className="font-bold text-gray-800">{t('letter.enclosuresTitle')}</p>
                <ul className="space-y-1">
                  {enclosures.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono font-bold text-gray-700">[ ]</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p>{t('letter.thankYou')}</p>

            <div className="pt-6 space-y-1">
              <p>{t('letter.yoursFaithfully')}</p>
              <p className="font-bold pt-4">{applicantName}</p>
              <p className="text-gray-600 text-xs pt-2">{t('letter.signatureLine')}</p>
              <p className="text-gray-600 text-xs">{t('letter.contactLine')}</p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
