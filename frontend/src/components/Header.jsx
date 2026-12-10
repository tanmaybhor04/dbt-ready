import React from 'react';
import {
  FiGlobe,
  FiUsers,
  FiFileText,
  FiUserCheck,
  FiLock,
  FiAward,
} from 'react-icons/fi';
import { DbtShieldLogo3D } from './HeritageArt';

export default function Header({
  language,
  onToggleLanguage,
  statsCount,
  activeMode,
  onModeChange,
  onOpenArchitecture,
  t,
  onLogoClick,
}) {
  const hasStats = typeof statsCount === 'number' && statsCount > 0;

  return (
    <header className="no-print bg-gradient-primary text-white shadow-[0_12px_32px_-8px_rgba(20,17,54,0.55)] sticky top-0 z-40 border-b border-amber-300/25">
      {/* Top Brass Filigree Strip */}
      <div className="brass-filigree-strip w-full" />

      <div className="max-w-4xl mx-auto px-4 py-2.5 relative">
        <div className="flex items-center justify-between gap-2">
          {/* Logo & Title */}
          <button
            type="button"
            onClick={onLogoClick}
            className="flex items-center gap-2.5 text-left group focus:outline-none min-h-[48px]"
            aria-label="DBT Ready Home"
          >
            <DbtShieldLogo3D size={44} />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-lg tracking-tight leading-none text-white">
                  {t('app.title')}
                </span>
                <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/10 border border-amber-200/25 text-amber-100">
                  <FiUsers className="w-3 h-3 text-emerald-300" />
                  {hasStats
                    ? t('app.studentsChecked', { count: statsCount })
                    : t('app.statsOffline')}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-amber-200/90 leading-tight mt-0.5 font-medium">
                {t('app.subtitle')}
              </p>
            </div>
          </button>

          {/* Right Controls: Glowing AWS Privacy Inspector Badge + Sculpted Language Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenArchitecture}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 active:translate-y-0.5 border border-emerald-300/40 text-emerald-200 text-xs font-bold shadow-[0_3px_0_rgba(6,95,70,0.6)] transition-all"
            >
              <FiLock className="w-3.5 h-3.5 text-emerald-300" />
              <span>{t('app.awsBadge')}</span>
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl bg-gradient-to-b from-amber-300/20 to-amber-500/15 hover:from-amber-300/30 hover:to-amber-500/25 active:translate-y-0.5 border border-amber-200/40 text-amber-50 text-sm font-bold shadow-[0_3px_0_rgba(120,53,15,0.55)] transition-all"
              aria-label="Toggle Language"
            >
              <FiGlobe className="w-4 h-4 text-amber-300" />
              <span>{language === 'en' ? 'EN ⟷ हिंदी' : 'हिंदी ⟷ EN'}</span>
            </button>
          </div>
        </div>

        {/* 3D Tactile Mode Switcher Tabs + Mobile Badges */}
        <div className="mt-2.5 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div
            className="inline-flex p-1 rounded-xl bg-indigo-950/75 border border-amber-200/20 shadow-inner w-full sm:w-auto"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeMode === 'student'}
              onClick={() => onModeChange('student')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-bold transition-all ${
                activeMode === 'student'
                  ? 'bg-gradient-to-b from-white to-amber-50 text-indigo-950 shadow-[0_3px_0_#c7d2fe,0_6px_12px_rgba(0,0,0,0.25)] border border-amber-200/70'
                  : 'text-indigo-100 hover:text-white'
              }`}
            >
              <FiUserCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t('app.modeStudent')}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeMode === 'scholarships'}
              onClick={() => onModeChange('scholarships')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-bold transition-all ${
                activeMode === 'scholarships'
                  ? 'bg-gradient-to-b from-white to-amber-50 text-indigo-950 shadow-[0_3px_0_#c7d2fe,0_6px_12px_rgba(0,0,0,0.25)] border border-amber-200/70'
                  : 'text-indigo-100 hover:text-white'
              }`}
            >
              <FiAward className="w-3.5 h-3.5 shrink-0 text-amber-500" />
              <span className="truncate">{t('app.modeScholarships')}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeMode === 'batch'}
              onClick={() => onModeChange('batch')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-bold transition-all ${
                activeMode === 'batch'
                  ? 'bg-gradient-to-b from-white to-amber-50 text-indigo-950 shadow-[0_3px_0_#c7d2fe,0_6px_12px_rgba(0,0,0,0.25)] border border-amber-200/70'
                  : 'text-indigo-100 hover:text-white'
              }`}
            >
              <FiFileText className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t('app.modeBatch')}</span>
            </button>
          </div>

          <div className="sm:hidden flex items-center justify-between w-full gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] text-amber-100">
              <FiUsers className="w-3 h-3 text-emerald-300" />
              <span>
                {hasStats
                  ? t('app.studentsChecked', { count: statsCount })
                  : t('app.statsOffline')}
              </span>
            </span>
            <button
              type="button"
              onClick={onOpenArchitecture}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-300/35 text-emerald-200 text-[11px] font-bold"
            >
              <FiLock className="w-3 h-3 text-emerald-300" />
              <span>{t('app.awsBadge')}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
