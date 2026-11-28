import React from 'react';
import { motion } from 'framer-motion';
import {
  FiShield,
  FiZap,
  FiGlobe,
  FiLock,
  FiArrowRight,
  FiPlayCircle,
  FiExternalLink,
  FiAlertTriangle,
} from 'react-icons/fi';
import {
  CarvedArchDivider,
  FloatingHero3DShowcase,
  IndianArchSilhouette,
  Interactive3DCard,
} from '../components/HeritageArt';

export default function Home({
  language,
  onSelectLanguage,
  onStart,
  onSampleDemo,
  t,
  strings,
}) {
  const features = [
    {
      icon: FiZap,
      title: t('features.instantCheck'),
      desc: t('features.instantCheckDesc'),
      medallion: 'from-amber-400 to-amber-600 text-indigo-950',
    },
    {
      icon: FiGlobe,
      title: t('features.bilingual'),
      desc: t('features.bilingualDesc'),
      medallion: 'from-indigo-600 to-indigo-900 text-amber-200',
    },
    {
      icon: FiLock,
      title: t('features.private'),
      desc: t('features.privateDesc'),
      medallion: 'from-emerald-500 to-emerald-700 text-white',
    },
  ];

  const chainStages = strings.home?.chainStages || [];
  const evidenceCards = strings.home?.evidenceCards || [];

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-7"
    >
      {/* Royal Sovereign 3D Hero Card */}
      <div className="glass-royal-card rounded-3xl overflow-hidden relative">
        {/* Ambient Heritage Glows */}
        <div className="pointer-events-none absolute -top-20 -left-20 w-64 h-64 rounded-full bg-amber-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-16 w-72 h-72 rounded-full bg-emerald-400/10 blur-3xl" />

        {/* Subtle Carved Corner Ornaments */}
        <div className="pointer-events-none absolute top-3 left-3 w-7 h-7 border-t-2 border-l-2 border-amber-300/45 rounded-tl-xl" />
        <div className="pointer-events-none absolute top-3 right-3 w-7 h-7 border-t-2 border-r-2 border-amber-300/45 rounded-tr-xl" />

        <div className="relative z-10 p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          {/* Left Column: Typography + Language + 3D CTAs */}
          <div className="lg:col-span-7 text-center lg:text-left space-y-5 text-white">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/15 border border-amber-300/40 text-xs sm:text-sm font-bold text-amber-200 shadow-inner">
              <FiShield className="w-4 h-4 text-emerald-300" />
              <span>{t('app.heroBadge')}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {t('app.tagline')}
            </h1>

            <p className="text-sm sm:text-base text-indigo-100/95 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              {t('app.heroDescription')}
            </p>

            {/* Quick Language Selector Pills */}
            <div className="flex justify-center lg:justify-start">
              <div className="inline-flex p-1 rounded-xl bg-indigo-950/75 border border-amber-200/25 shadow-inner">
                <button
                  type="button"
                  onClick={() => onSelectLanguage('en')}
                  className={`px-4 py-2 min-h-[44px] rounded-lg text-sm font-bold transition-all ${
                    language === 'en'
                      ? 'bg-gradient-to-b from-white to-amber-50 text-indigo-950 shadow'
                      : 'text-indigo-100 hover:text-white'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => onSelectLanguage('hi')}
                  className={`px-4 py-2 min-h-[44px] rounded-lg text-sm font-bold transition-all ${
                    language === 'hi'
                      ? 'bg-gradient-to-b from-white to-amber-50 text-indigo-950 shadow'
                      : 'text-indigo-100 hover:text-white'
                  }`}
                >
                  हिन्दी
                </button>
              </div>
            </div>

            {/* 3D Extruded Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-1">
              <button
                type="button"
                onClick={onStart}
                className="btn-3d-emerald w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-4 min-h-[54px] rounded-2xl font-extrabold text-base"
              >
                <span>{t('app.startNow')}</span>
                <FiArrowRight className="w-5 h-5" />
              </button>

              {onSampleDemo && (
                <button
                  type="button"
                  onClick={onSampleDemo}
                  className="btn-3d-gold w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 min-h-[54px] rounded-2xl font-extrabold text-sm sm:text-base"
                >
                  <FiPlayCircle className="w-5 h-5 text-indigo-950" />
                  <span>{t('app.trySampleDemo')}</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Spatial 3D Hero Showcase */}
          <div className="lg:col-span-5">
            <FloatingHero3DShowcase t={t} />
          </div>
        </div>

        {/* Minimalist Architectural Silhouette Rim */}
        <IndianArchSilhouette className="text-amber-200/40" />
      </div>

      {/* 3D Interactive Feature Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {features.map((feat, idx) => {
          const Icon = feat.icon;
          return (
            <Interactive3DCard
              key={idx}
              className="glass-heritage-card carved-corner-frame rounded-3xl p-5 h-full flex sm:flex-col items-start gap-3.5"
            >
              <div
                className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${feat.medallion} flex items-center justify-center shrink-0 shadow-[0_6px_14px_-3px_rgba(30,27,75,0.28)] border border-white/50`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-indigo-950 text-sm sm:text-base">
                  {feat.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            </Interactive3DCard>
          );
        })}
      </div>

      <CarvedArchDivider label={t('app.heritageCrest')} />

      {/* 4-Stage Scholarship DBT Chain */}
      {chainStages.length > 0 && (
        <div className="glass-heritage-card carved-corner-frame rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display font-extrabold text-lg sm:text-xl text-indigo-950">
              {t('home.chainTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {t('home.chainSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            {chainStages.map((stage, idx) => (
              <div
                key={stage.step}
                className={`relative rounded-2xl border p-4 flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 transition-all ${
                  idx === 3
                    ? 'bg-gradient-to-br from-emerald-50 to-emerald-100/70 border-emerald-300 shadow-[0_6px_14px_-6px_rgba(16,185,129,0.25)]'
                    : 'bg-white/90 border-amber-200/80 shadow-[0_6px_14px_-6px_rgba(180,83,9,0.16)]'
                }`}
              >
                <div className="flex items-center justify-between w-full sm:w-full gap-2">
                  <span
                    className={`w-8 h-8 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 shadow-md ${
                      idx === 3
                        ? 'bg-gradient-to-br from-emerald-500 to-emerald-700 text-white border border-emerald-200'
                        : 'bg-gradient-to-br from-indigo-700 to-indigo-950 text-amber-200 border border-amber-300/60'
                    }`}
                  >
                    {stage.step}
                  </span>
                  {idx < chainStages.length - 1 && (
                    <span className="hidden sm:inline-flex text-amber-600 font-bold text-sm">
                      ⟶
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <div className="font-bold text-sm text-indigo-950">
                    {stage.title}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">{stage.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Why Students Lose Scholarships (Verified Cases) */}
      {evidenceCards.length > 0 && (
        <div className="space-y-3.5">
          <div className="flex items-center gap-2 px-1">
            <span className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center">
              <FiAlertTriangle className="w-4 h-4 text-amber-700" />
            </span>
            <h2 className="font-display font-extrabold text-base sm:text-lg text-indigo-950">
              {t('home.evidenceTitle')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {evidenceCards.map((card, idx) => (
              <Interactive3DCard
                key={idx}
                intensity={5}
                className="glass-heritage-card carved-corner-frame rounded-3xl p-5 h-full flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <span className="inline-block text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-950 text-amber-200 border border-amber-300/40">
                    {card.source}
                  </span>
                  <h3 className="font-bold text-sm sm:text-base text-indigo-950 leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {card.summary}
                  </p>
                </div>

                <a
                  href={card.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800 hover:text-indigo-900 pt-1 min-h-[36px]"
                >
                  <span>{card.linkLabel}</span>
                  <FiExternalLink className="w-3.5 h-3.5" />
                </a>
              </Interactive3DCard>
            ))}
          </div>
        </div>
      )}
    </motion.section>
  );
}
