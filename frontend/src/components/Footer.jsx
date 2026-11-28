import React from 'react';
import { FiLock, FiCloud, FiLayers } from 'react-icons/fi';
import { IndianArchSilhouette } from './HeritageArt';

export default function Footer({ onOpenArchitecture, t }) {
  return (
    <footer className="no-print mt-auto relative bg-white/80 backdrop-blur-md border-t border-amber-200/80">
      {/* Subtle Heritage Arch Skyline Silhouette */}
      <IndianArchSilhouette className="text-indigo-900 -mt-[26px] opacity-75" />

      <div className="max-w-4xl mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 text-center sm:text-left">
        <p className="font-semibold text-indigo-950">{t('footer.hackathon')}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-1 text-indigo-800 font-semibold">
            <FiCloud className="w-3.5 h-3.5 text-amber-600" />
            {t('footer.poweredBy')}
          </span>
          <span className="text-amber-400">•</span>
          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
            <FiLock className="w-3.5 h-3.5" />
            {t('footer.privacy')}
          </span>
          {onOpenArchitecture && (
            <>
              <span className="text-amber-400">•</span>
              <button
                type="button"
                onClick={onOpenArchitecture}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-indigo-950 font-bold transition-colors"
              >
                <FiLayers className="w-3.5 h-3.5 text-amber-700" />
                <span>{t('footer.inspectArch')}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </footer>
  );
}
