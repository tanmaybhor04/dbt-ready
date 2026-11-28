import React from 'react';
import { motion } from 'framer-motion';
import {
  FiCheckCircle,
  FiXCircle,
  FiEyeOff,
  FiArrowRight,
  FiArrowLeft,
} from 'react-icons/fi';
import { DbtShieldLogo3D } from './HeritageArt';

export default function PrivacyNotice({ onContinue, onBack, t, strings }) {
  const dos = strings.privacy?.dos || [];
  const donts = strings.privacy?.donts || [];

  return (
    <div className="glass-heritage-card carved-corner-frame rounded-3xl p-5 sm:p-8 space-y-6">
      {/* Top 3D Shield Vault Emblem */}
      <div className="text-center space-y-3">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 16 }}
          className="w-24 h-24 mx-auto arch-mask bg-gradient-to-b from-indigo-900 to-indigo-950 border-2 border-amber-300/70 flex items-center justify-center shadow-[0_14px_28px_-8px_rgba(30,27,75,0.45)]"
        >
          <DbtShieldLogo3D size={64} />
        </motion.div>
        <h2 className="font-display text-2xl font-extrabold text-indigo-950">
          {t('privacy.title')}
        </h2>
        <p className="text-sm sm:text-base text-slate-600">{t('privacy.subtitle')}</p>
      </div>

      {/* Highlighted Mask Aadhaar Callout */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl bg-gradient-to-r from-amber-50 via-amber-100/70 to-amber-50 border-2 border-amber-400/80 p-4 sm:p-5 flex items-start gap-3.5 shadow-[0_8px_18px_-8px_rgba(217,119,6,0.3)]"
      >
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-indigo-950 flex items-center justify-center shrink-0 mt-0.5 shadow-md border border-amber-200">
          <FiEyeOff className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-extrabold text-amber-950 text-base">
            {t('privacy.highlightTitle')}
          </h3>
          <p className="text-sm sm:text-base text-amber-950/90 mt-1 leading-relaxed font-medium">
            {t('privacy.highlightText')}
          </p>
        </div>
      </motion.div>

      {/* DOs and DON'Ts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-emerald-50/80 backdrop-blur-sm border border-emerald-300/80 p-4 sm:p-5 space-y-3 shadow-sm">
          <h4 className="font-extrabold text-emerald-900 text-xs uppercase tracking-widest">
            {t('privacy.doTitle')}
          </h4>
          <ul className="space-y-2.5">
            {dos.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-emerald-950">
                <FiCheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl bg-red-50/80 backdrop-blur-sm border border-red-300/80 p-4 sm:p-5 space-y-3 shadow-sm">
          <h4 className="font-extrabold text-red-900 text-xs uppercase tracking-widest">
            {t('privacy.dontTitle')}
          </h4>
          <ul className="space-y-2.5">
            {donts.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-red-950">
                <FiXCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse sm:flex-row items-center gap-3 pt-2">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl border-2 border-amber-200 bg-white/90 text-indigo-950 font-bold hover:bg-amber-50 active:translate-y-0.5 transition-all"
          >
            <FiArrowLeft className="w-4 h-4" />
            <span>{t('app.back')}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onContinue}
          className="btn-3d-indigo w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[54px] rounded-2xl font-extrabold text-base"
        >
          <span>{t('privacy.understandBtn')}</span>
          <FiArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
