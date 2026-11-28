import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiX,
  FiCloud,
  FiShield,
  FiCpu,
  FiDatabase,
  FiVolume2,
  FiGlobe,
  FiLock,
  FiAlertCircle,
  FiArrowRight,
  FiCheckCircle,
} from 'react-icons/fi';
import { checkHealth } from '../utils/api';
import { DbtShieldLogo3D } from './HeritageArt';

const NODE_ICONS = {
  cloudfront: FiGlobe,
  apigw: FiCpu,
  textract: FiShield,
  bedrock: FiVolume2,
  dynamo: FiDatabase,
};

export default function ArchitectureModal({ isOpen, onClose, t, strings }) {
  const [health, setHealth] = useState({ state: 'loading', localMode: null });
  const [selectedNodeId, setSelectedNodeId] = useState('textract');

  const nodes = strings.architecture?.nodes || [];
  const privacyRules = strings.architecture?.privacyRules || [];

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setHealth({ state: 'loading', localMode: null });

    checkHealth()
      .then((res) => {
        if (!active) return;
        setHealth({
          state: 'ok',
          localMode: Boolean(res?.local_mode),
        });
      })
      .catch(() => {
        if (!active) return;
        setHealth({ state: 'offline', localMode: null });
      });

    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const activeNode =
    nodes.find((n) => n.id === selectedNodeId) || nodes[0] || null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-indigo-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={t('architecture.title')}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl glass-heritage-card rounded-3xl border-2 border-amber-300/80 overflow-hidden my-auto max-h-[92vh] flex flex-col shadow-2xl"
          >
            <div className="brass-filigree-strip w-full" />

            {/* Header */}
            <div className="bg-gradient-primary text-white px-5 py-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <DbtShieldLogo3D size={42} animated={false} />
                <div>
                  <h2 className="font-display font-bold text-base sm:text-lg leading-snug">
                    {t('architecture.title')}
                  </h2>
                  <p className="text-xs text-amber-200/90 mt-0.5">
                    {t('architecture.subtitle')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-amber-200/30 flex items-center justify-center shrink-0 transition-colors"
                aria-label={t('architecture.closeBtn')}
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-5 overflow-y-auto bg-sandstone-50/75">
              {/* Live Runtime Pill */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/90 border border-amber-200 px-4 py-3 shadow-sm">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  {t('architecture.statusLabel')}
                </span>
                {health.state === 'loading' ? (
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-indigo-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping" />
                    Checking /api/health...
                  </span>
                ) : health.state === 'ok' ? (
                  <span
                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border ${
                      health.localMode
                        ? 'bg-indigo-100 text-indigo-900 border-indigo-200'
                        : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        health.localMode ? 'bg-indigo-600' : 'bg-emerald-600'
                      }`}
                    />
                    {health.localMode
                      ? t('architecture.statusLocal')
                      : t('architecture.statusAws')}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-950 border border-amber-300">
                    <span className="w-2 h-2 rounded-full bg-amber-600" />
                    {t('architecture.statusOffline')}
                  </span>
                )}
              </div>

              {/* Interactive 3D AWS Pipeline Tiles */}
              <div className="space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-950">
                  {t('architecture.pipelineTitle')}
                </h3>
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  {nodes.map((node, idx) => {
                    const Icon = NODE_ICONS[node.id] || FiCloud;
                    const isSelected = activeNode?.id === node.id;
                    return (
                      <React.Fragment key={node.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedNodeId(node.id)}
                          className={`flex-1 min-w-[115px] text-left p-2.5 rounded-2xl border-2 active:translate-y-0.5 transition-all ${
                            isSelected
                              ? 'border-amber-500 bg-gradient-to-b from-indigo-900 to-indigo-950 text-white shadow-[0_4px_0_#141136]'
                              : 'border-amber-200 bg-white text-indigo-950 shadow-[0_3px_0_#fde68a] hover:border-amber-400'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                isSelected ? 'text-amber-300' : 'text-indigo-700'
                              }`}
                            />
                            <span className="text-xs font-extrabold truncate">
                              {node.title}
                            </span>
                          </div>
                          <div
                            className={`text-[11px] font-semibold mt-0.5 truncate ${
                              isSelected ? 'text-amber-200' : 'text-indigo-700'
                            }`}
                          >
                            {node.role}
                          </div>
                        </button>
                        {idx < nodes.length - 1 && (
                          <FiArrowRight className="hidden sm:block w-3.5 h-3.5 text-amber-600 shrink-0" />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>

                {activeNode && (
                  <div className="rounded-2xl bg-white/95 border border-amber-300/80 p-3.5 text-xs sm:text-sm text-indigo-950 leading-relaxed shadow-sm">
                    <span className="font-extrabold text-amber-900">{activeNode.title}: </span>
                    {activeNode.detail}
                  </div>
                )}
              </div>

              {/* Privacy Guarantees */}
              <div className="rounded-2xl bg-emerald-50/90 border border-emerald-300 p-4 space-y-2.5 shadow-sm">
                <div className="flex items-center gap-2 text-emerald-950 font-extrabold text-sm">
                  <FiLock className="w-4 h-4 text-emerald-700" />
                  <span>{t('architecture.privacyTitle')}</span>
                </div>
                <ul className="space-y-2">
                  {privacyRules.map((rule, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs sm:text-sm text-emerald-950"
                    >
                      <FiCheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Honest Scope Note */}
              <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 text-xs text-amber-950 flex items-start gap-2.5 leading-relaxed">
                <FiAlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>{t('architecture.scopeNote')}</span>
              </div>
            </div>

            {/* Footer Action */}
            <div className="px-5 py-3.5 bg-white/90 border-t border-amber-200 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="btn-3d-indigo px-5 py-2.5 min-h-[44px] rounded-xl font-bold text-sm"
              >
                {t('architecture.closeBtn')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
