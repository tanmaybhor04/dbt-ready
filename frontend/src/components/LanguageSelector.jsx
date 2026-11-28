import React from 'react';
import { motion } from 'framer-motion';
import { FiArrowRight, FiCheck } from 'react-icons/fi';
import { CarvedArchDivider, Interactive3DCard } from './HeritageArt';

export default function LanguageSelector({ language, onSelect, t }) {
  const options = [
    {
      code: 'en',
      seal: 'A',
      badge: 'ENGLISH',
      flag: '🇮🇳',
      name: t('languageSelector.enName'),
      sub: t('languageSelector.enSub'),
      sample: 'Check Aadhaar & Passbook in English',
    },
    {
      code: 'hi',
      seal: 'अ',
      badge: 'हिन्दी',
      flag: '🇮🇳',
      name: t('languageSelector.hiName'),
      sub: t('languageSelector.hiSub'),
      sample: 'आधार और पासबुक की जांच हिंदी में करें',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-indigo-950">
          {t('languageSelector.title')}
        </h2>
        <p className="text-sm sm:text-base text-slate-600 max-w-md mx-auto">
          {t('languageSelector.subtitle')}
        </p>
      </div>

      <CarvedArchDivider />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {options.map((opt, idx) => {
          const isSelected = language === opt.code;
          return (
            <motion.div
              key={opt.code}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1, duration: 0.35 }}
            >
              <Interactive3DCard
                as="button"
                onClick={() => onSelect(opt.code)}
                className={`w-full text-left p-6 rounded-3xl carved-corner-frame min-h-[168px] flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'glass-royal-card text-white ring-4 ring-amber-300/50 shadow-[0_18px_38px_-10px_rgba(30,27,75,0.45)]'
                    : 'glass-heritage-card text-indigo-950 hover:border-amber-400'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-3">
                    {/* Embossed Metallic 3D Seal Medallion */}
                    <div
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center font-crest font-extrabold text-2xl shadow-lg border-2 ${
                        isSelected
                          ? 'bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 text-indigo-950 border-amber-100'
                          : 'bg-gradient-to-br from-indigo-700 to-indigo-950 text-amber-200 border-amber-300/70'
                      }`}
                    >
                      {opt.seal}
                    </div>
                    <div>
                      <span
                        className={`text-[10px] font-extrabold tracking-widest uppercase block ${
                          isSelected ? 'text-amber-300' : 'text-amber-700'
                        }`}
                      >
                        {opt.badge}
                      </span>
                      <span className="text-xl" aria-hidden="true">
                        {opt.flag}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors shadow-sm ${
                      isSelected
                        ? 'bg-emerald-500 text-white border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {isSelected ? (
                      <FiCheck className="w-4 h-4" />
                    ) : (
                      <FiArrowRight className="w-4 h-4" />
                    )}
                  </div>
                </div>

                <div className="mt-5">
                  <div
                    className={`text-2xl font-extrabold ${
                      isSelected ? 'text-white' : 'text-indigo-950'
                    }`}
                  >
                    {opt.name}
                  </div>
                  <div
                    className={`text-sm font-semibold mt-0.5 ${
                      isSelected ? 'text-amber-200' : 'text-indigo-700'
                    }`}
                  >
                    {opt.sub}
                  </div>
                  <div
                    className={`text-xs mt-1.5 ${
                      isSelected ? 'text-indigo-200' : 'text-slate-500'
                    }`}
                  >
                    {opt.sample}
                  </div>
                </div>
              </Interactive3DCard>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
