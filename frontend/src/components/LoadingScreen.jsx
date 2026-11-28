import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiCheckCircle } from 'react-icons/fi';
import { DbtShieldLogo3D } from './HeritageArt';

export default function LoadingScreen({ t, strings }) {
  const steps = strings.loading?.steps || [];
  const facts = strings.loading?.facts || [];

  const [stepIdx, setStepIdx] = useState(0);
  const [factIdx, setFactIdx] = useState(0);

  useEffect(() => {
    const stepTimer = setInterval(() => {
      setStepIdx((prev) => (steps.length ? (prev + 1) % steps.length : 0));
    }, 1100);
    const factTimer = setInterval(() => {
      setFactIdx((prev) => (facts.length ? (prev + 1) % facts.length : 0));
    }, 3400);

    return () => {
      clearInterval(stepTimer);
      clearInterval(factTimer);
    };
  }, [steps.length, facts.length]);

  const progressPct = steps.length
    ? Math.min(95, Math.round(((stepIdx + 1) / steps.length) * 90))
    : 65;

  return (
    <div className="glass-heritage-card carved-corner-frame rounded-3xl p-6 sm:p-10 text-center space-y-6">
      {/* Rotating Lotus Mandala Halo + Pulsing 3D Shield */}
      <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-amber-300/30 animate-ping" />
        <svg
          className="absolute inset-0 w-32 h-32 animate-orbit-slow opacity-70"
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="60"
            cy="60"
            r="54"
            stroke="#D97706"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <circle
              key={deg}
              cx="60"
              cy="6"
              r="3"
              fill="#312E81"
              transform={`rotate(${deg} 60 60)`}
            />
          ))}
        </svg>

        <motion.div
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="relative w-20 h-20 rounded-2xl bg-gradient-to-b from-indigo-900 to-indigo-950 border-2 border-amber-300/70 flex items-center justify-center shadow-[0_12px_28px_-6px_rgba(30,27,75,0.5)]"
        >
          <DbtShieldLogo3D size={60} animated={false} />
        </motion.div>
      </div>

      {/* Title + Animated Dots */}
      <div className="space-y-2">
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-indigo-950 flex items-center justify-center gap-1.5">
          <span>{t('loading.title')}</span>
          <span className="inline-flex items-center gap-1 ml-1">
            <span className="w-2 h-2 rounded-full bg-amber-600 pulse-dot" />
            <span className="w-2 h-2 rounded-full bg-indigo-700 pulse-dot" />
            <span className="w-2 h-2 rounded-full bg-emerald-600 pulse-dot" />
          </span>
        </h2>
        <p className="text-sm text-slate-600">{t('loading.subtitle')}</p>
      </div>

      {/* Progress Bar */}
      <div className="max-w-md mx-auto space-y-2">
        <div className="w-full h-3 bg-sandstone-100 border border-amber-200/80 rounded-full overflow-hidden shadow-inner">
          <motion.div
            className="progress-bar"
            initial={{ width: '15%' }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.6 }}
          />
        </div>
        {steps[stepIdx] && (
          <p className="text-xs font-bold text-indigo-900 inline-flex items-center gap-1.5">
            <FiCheckCircle className="w-3.5 h-3.5 text-emerald-600" />
            <span>{steps[stepIdx]}</span>
          </p>
        )}
      </div>

      {/* Skeleton Shimmer Preview Cards */}
      <div className="max-w-md mx-auto space-y-2.5 pt-1">
        <div className="h-12 rounded-2xl shimmer border border-amber-200/60" />
        <div className="h-12 rounded-2xl shimmer border border-amber-200/60" />
      </div>

      {/* Rotating Verified Facts */}
      {facts.length > 0 && (
        <div className="max-w-lg mx-auto rounded-2xl bg-gradient-to-br from-amber-50 to-white border border-amber-300/80 p-4 text-left space-y-1.5 shadow-sm">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800">
            💡 {t('loading.didYouKnow')}
          </div>
          <AnimatePresence mode="wait">
            <motion.p
              key={factIdx}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
              className="text-xs sm:text-sm text-indigo-950 leading-relaxed font-medium"
            >
              {facts[factIdx]}
            </motion.p>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
