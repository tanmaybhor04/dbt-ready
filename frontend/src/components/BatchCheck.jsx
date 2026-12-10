import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  FiUpload,
  FiPlay,
  FiDownload,
  FiAlertCircle,
  FiCheckCircle,
  FiAlertTriangle,
  FiXCircle,
  FiLock,
  FiZap,
} from 'react-icons/fi';
import { runBatchCheck } from '../utils/api';

const SAMPLE_BATCH_CSV = `student_id,aadhaar_name,bank_name,ifsc,account_no_last4
STU-101,PRIYA SHARMA,PRIYA SHARMA,SBIN0001109,9054
STU-102,RAHUL KUMAR,R. KUMAR,SBIN0001234,4521
STU-103,SNEHA PATEL,SMT SNEHA PATEL,ICIC0000321,7842
STU-104,ANITA KUMARI DEVI,SURESH PRASAD,PUNB0123400,9013
STU-105,VIKAS YADAV,VIKAS YADAV,BADIFSC99,3312
STU-106,MOHD ARIF KHAN,MOHAMMAD ARIF KHAN,UBIN0531243,8820
STU-107,AMIT SHARMA,SHARMA AMIT,HDFC0001201,6104
STU-108,POOJA DESHMUKH,POOJA DESHMUKH,MAHB0000150,2490
STU-109,ROHIT VERMA,ROHIT VERMA,CNRB0002410,12
STU-110,KAVITA NAIR,KAVITA RAMESH NAIR,FDRL0001025,5518`;

export default function BatchCheck({ language, t }) {
  const [csvText, setCsvText] = useState(SAMPLE_BATCH_CSV);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [batchResult, setBatchResult] = useState(null);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
        setError('');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRunBatch = async (overrideCsv = null) => {
    const textToRun = typeof overrideCsv === 'string' ? overrideCsv : csvText;
    if (!textToRun.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await runBatchCheck({ csvText: textToRun, language });
      setBatchResult(res);
      setFilter('all');
    } catch (err) {
      if (err.code === 'TIMEOUT') {
        setError(t('errors.timeout'));
      } else if (err.code === 'NETWORK') {
        setError(t('errors.network'));
      } else {
        setError(err.message || t('errors.generic'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLoadAndRunSample = () => {
    setCsvText(SAMPLE_BATCH_CSV);
    handleRunBatch(SAMPLE_BATCH_CSV);
  };

  const handleDownloadFlagged = () => {
    if (!batchResult?.results) return;
    const flagged = batchResult.results.filter((r) => r.status !== 'green');
    const header = 'student_id,aadhaar_name,bank_name,ifsc,status,reason_codes,issues\n';
    const rows = flagged
      .map((r) => {
        const escape = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
        return [
          escape(r.student_id),
          escape(r.aadhaar_name),
          escape(r.bank_name),
          escape(r.ifsc),
          escape(r.status),
          escape((r.reason_codes || []).join('; ')),
          escape((r.issues || []).join('; ')),
        ].join(',');
      })
      .join('\n');

    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'dbt-flagged-students.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredRows = (batchResult?.results || []).filter((r) =>
    filter === 'all' ? true : r.status === filter
  );

  const summary = batchResult?.summary || { total: 0, green: 0, amber: 0, red: 0 };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5"
    >
      <div className="glass-heritage-card carved-corner-frame rounded-3xl p-5 sm:p-7 space-y-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-950 text-amber-200 border border-amber-300/40 text-xs font-bold">
            {t('batch.badge')}
          </span>
          <h2 className="font-display text-2xl font-extrabold text-indigo-950">
            {t('batch.title')}
          </h2>
          <p className="text-sm text-slate-600">{t('batch.subtitle')}</p>
        </div>

        <div className="rounded-2xl bg-amber-50 border border-amber-300/80 p-3.5 text-xs sm:text-sm text-amber-950 flex items-start gap-2.5">
          <FiLock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span className="font-semibold">{t('batch.privacyWarning')}</span>
        </div>

        {/* Upload / Load Sample Buttons */}
        <div className="flex flex-wrap gap-2.5">
          <label className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[48px] rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-indigo-950 text-sm font-bold cursor-pointer shadow-[0_3px_0_#fde68a] transition-all">
            <FiUpload className="w-4 h-4 text-amber-700" />
            <span>{t('batch.uploadCsv')}</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleFileUpload}
            />
          </label>

          <button
            type="button"
            onClick={() => setCsvText(SAMPLE_BATCH_CSV)}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[48px] rounded-xl border border-amber-200 bg-white hover:bg-amber-50 text-indigo-950 text-sm font-bold shadow-[0_3px_0_#e2e8f0] active:translate-y-0.5 transition-all"
          >
            <FiZap className="w-4 h-4 text-indigo-700" />
            <span>{t('batch.loadSampleBtn')}</span>
          </button>

          <button
            type="button"
            onClick={handleLoadAndRunSample}
            disabled={loading}
            className="btn-3d-gold inline-flex items-center gap-2 px-4 py-2.5 min-h-[48px] rounded-xl text-sm font-extrabold disabled:opacity-60"
          >
            <FiPlay className="w-4 h-4 text-indigo-950" />
            <span>{t('batch.runSampleDemoBtn')}</span>
          </button>
        </div>

        <textarea
          rows={6}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder={t('batch.csvPlaceholder')}
          className="w-full rounded-2xl border-2 border-amber-200/80 p-3.5 font-mono text-xs sm:text-sm bg-white/85 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-200 shadow-inner"
        />

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800 flex items-start gap-2">
            <FiAlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => handleRunBatch()}
          disabled={loading}
          className="btn-3d-indigo w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[50px] rounded-xl font-extrabold text-sm sm:text-base disabled:opacity-60"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-amber-300 rounded-full animate-spin" />
              <span>{t('batch.running')}</span>
            </>
          ) : (
            <>
              <FiPlay className="w-4 h-4" />
              <span>{t('batch.runBatchBtn')}</span>
            </>
          )}
        </button>
      </div>

      {/* Batch Results */}
      {batchResult && (
        <div className="space-y-4">
          {/* 3D Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="glass-heritage-card rounded-2xl p-4 text-center">
              <div className="text-2xl font-extrabold text-indigo-950">{summary.total}</div>
              <div className="text-xs font-bold text-slate-500">{t('batch.summaryTotal')}</div>
            </div>
            <div className="bg-emerald-50/90 rounded-2xl border-2 border-emerald-300 p-4 text-center shadow-[0_4px_0_#a7f3d0]">
              <div className="text-2xl font-extrabold text-emerald-700">{summary.green}</div>
              <div className="text-xs font-bold text-emerald-800">{t('batch.summaryGreen')}</div>
            </div>
            <div className="bg-amber-50/90 rounded-2xl border-2 border-amber-300 p-4 text-center shadow-[0_4px_0_#fde68a]">
              <div className="text-2xl font-extrabold text-amber-700">{summary.amber}</div>
              <div className="text-xs font-bold text-amber-800">{t('batch.summaryAmber')}</div>
            </div>
            <div className="bg-red-50/90 rounded-2xl border-2 border-red-300 p-4 text-center shadow-[0_4px_0_#fecaca]">
              <div className="text-2xl font-extrabold text-red-700">{summary.red}</div>
              <div className="text-xs font-bold text-red-800">{t('batch.summaryRed')}</div>
            </div>
          </div>

          {/* Filter Bar + Download Flagged */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {['all', 'red', 'amber', 'green'].map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-extrabold uppercase transition-all ${
                    filter === key
                      ? 'bg-indigo-950 text-amber-200 border border-amber-300/60 shadow-inner'
                      : 'bg-white border border-amber-200 text-indigo-950 hover:bg-amber-50 shadow-[0_2px_0_#e2e8f0]'
                  }`}
                >
                  {key === 'all' ? t('batch.filterAll') : key}
                </button>
              ))}
            </div>

            {summary.amber + summary.red > 0 && (
              <button
                type="button"
                onClick={handleDownloadFlagged}
                className="btn-3d-emerald inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-xl font-extrabold text-xs"
              >
                <FiDownload className="w-4 h-4" />
                <span>{t('batch.downloadFlaggedBtn')}</span>
              </button>
            )}
          </div>

          {/* Responsive Rows */}
          <div className="space-y-2.5">
            {filteredRows.map((row) => {
              const Icon =
                row.status === 'green'
                  ? FiCheckCircle
                  : row.status === 'amber'
                  ? FiAlertTriangle
                  : FiXCircle;
              const badgeStyle =
                row.status === 'green'
                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                  : row.status === 'amber'
                  ? 'bg-amber-100 text-amber-950 border-amber-300'
                  : 'bg-red-100 text-red-900 border-red-300';

              return (
                <div
                  key={row.student_id}
                  className="glass-heritage-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-indigo-950 text-amber-200">
                        {row.student_id}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-extrabold uppercase ${badgeStyle}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {row.status}
                      </span>
                      <span className="font-mono text-xs text-slate-500 font-semibold">
                        {row.ifsc}
                      </span>
                    </div>
                    <div className="text-sm text-indigo-950">
                      <span className="font-bold">{row.aadhaar_name}</span>
                      <span className="text-amber-600 mx-2">↔</span>
                      <span className="font-bold">{row.bank_name}</span>
                    </div>
                    {Array.isArray(row.issues) && row.issues.length > 0 && (
                      <p className="text-xs text-red-700 font-semibold">
                        {row.issues.join(' • ')}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
}
