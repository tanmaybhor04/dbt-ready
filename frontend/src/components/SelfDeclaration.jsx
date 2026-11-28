import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiInfo,
  FiArrowLeft,
  FiArrowRight,
  FiCheck,
  FiX,
  FiHelpCircle,
  FiAlertCircle,
} from 'react-icons/fi';

const QUESTION_KEYS = [
  'own_name',
  'active_12m',
  'aadhaar_seeded',
  'mobile_linked',
];

export default function SelfDeclaration({
  values,
  onChange,
  onSubmit,
  onBack,
  apiError,
  t,
}) {
  const [openTooltip, setOpenTooltip] = useState(null);

  const handleSelect = (key, choice) => {
    onChange({
      ...values,
      [key]: choice,
    });
  };

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="font-display text-2xl font-extrabold text-indigo-950">
          {t('declaration.title')}
        </h2>
        <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
          {t('declaration.subtitle')}
        </p>
      </div>

      <div className="space-y-4">
        {QUESTION_KEYS.map((key, index) => {
          const current = values[key] || 'unknown';
          const isTooltipOpen = openTooltip === key;

          return (
            <motion.div
              key={key}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06 }}
              className="glass-heritage-card carved-corner-frame rounded-3xl p-4 sm:p-5 space-y-3.5"
            >
              {/* Question Header + Info Tooltip Toggle */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-700 to-indigo-950 text-amber-200 border border-amber-300/60 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                    {index + 1}
                  </span>
                  <p className="font-bold text-indigo-950 text-sm sm:text-base leading-snug">
                    {t(`declaration.questions.${key}.question`)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* Visual Toggle Switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={current === 'yes'}
                    aria-label={t(`declaration.questions.${key}.question`)}
                    onClick={() =>
                      handleSelect(key, current === 'yes' ? 'no' : 'yes')
                    }
                    className={`toggle-switch ${
                      current === 'yes'
                        ? 'bg-emerald-500'
                        : current === 'no'
                        ? 'bg-red-500'
                        : 'bg-amber-400'
                    }`}
                  >
                    <span
                      className={`toggle-knob ${
                        current === 'yes'
                          ? 'translate-x-5'
                          : current === 'unknown'
                          ? 'translate-x-2.5'
                          : 'translate-x-0'
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => setOpenTooltip(isTooltipOpen ? null : key)}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors border ${
                      isTooltipOpen
                        ? 'bg-indigo-950 border-amber-300/60 text-amber-200 shadow-sm'
                        : 'bg-amber-50 border-amber-200 text-indigo-900 hover:bg-amber-100'
                    }`}
                    aria-label="Why this matters"
                  >
                    <FiInfo className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Animated Tooltip Explanation */}
              <AnimatePresence>
                {isTooltipOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="rounded-2xl bg-indigo-50/90 border border-indigo-200 p-3 text-xs sm:text-sm text-indigo-950 leading-relaxed">
                      {t(`declaration.questions.${key}.tooltip`)}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* 3D Recessed / Raised Tri-State Pill Buttons */}
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSelect(key, 'yes')}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[48px] rounded-xl border text-xs sm:text-sm font-extrabold transition-all ${
                    current === 'yes'
                      ? 'bg-gradient-to-b from-emerald-500 to-emerald-600 border-emerald-400 text-white translate-y-0.5 shadow-inner'
                      : 'bg-white border-amber-200/80 text-slate-700 shadow-[0_3px_0_#e2e8f0] hover:border-emerald-300'
                  }`}
                >
                  <FiCheck className="w-4 h-4 shrink-0" />
                  <span>{t('declaration.yes')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelect(key, 'no')}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[48px] rounded-xl border text-xs sm:text-sm font-extrabold transition-all ${
                    current === 'no'
                      ? 'bg-gradient-to-b from-red-500 to-red-600 border-red-400 text-white translate-y-0.5 shadow-inner'
                      : 'bg-white border-amber-200/80 text-slate-700 shadow-[0_3px_0_#e2e8f0] hover:border-red-300'
                  }`}
                >
                  <FiX className="w-4 h-4 shrink-0" />
                  <span>{t('declaration.no')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelect(key, 'unknown')}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 min-h-[48px] rounded-xl border text-xs sm:text-sm font-extrabold transition-all ${
                    current === 'unknown'
                      ? 'bg-gradient-to-b from-amber-400 to-amber-500 border-amber-300 text-indigo-950 translate-y-0.5 shadow-inner'
                      : 'bg-white border-amber-200/80 text-slate-700 shadow-[0_3px_0_#e2e8f0] hover:border-amber-300'
                  }`}
                >
                  <FiHelpCircle className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t('declaration.dontKnow')}</span>
                </button>
              </div>

              {current === 'unknown' && (
                <p className="text-xs text-amber-900 bg-amber-50 border border-amber-300/80 rounded-xl px-3 py-2 font-semibold">
                  ⚠️ {t('declaration.dontKnowHint')}
                </p>
              )}
            </motion.div>
          );
        })}
      </div>

      {apiError && (
        <div className="rounded-2xl bg-red-50 border-2 border-red-200 p-4 text-sm text-red-800 flex items-start gap-2.5">
          <FiAlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <span>{apiError}</span>
        </div>
      )}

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
          type="button"
          onClick={onSubmit}
          className="btn-3d-emerald w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-6 py-4 min-h-[54px] rounded-2xl font-extrabold text-base"
        >
          <span>{t('declaration.runCheckBtn')}</span>
          <FiArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
