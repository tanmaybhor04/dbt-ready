import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FiCheckCircle,
  FiAlertTriangle,
  FiXCircle,
  FiVolume2,
  FiVolumeX,
  FiFileText,
  FiShare2,
  FiRefreshCw,
  FiExternalLink,
  FiShield,
  FiCheck,
  FiEdit2,
  FiMapPin,
  FiMessageCircle,
  FiAward,
  FiArrowRight,
} from 'react-icons/fi';
import { CarvedArchDivider } from './HeritageArt';

const CONFETTI_COLORS = ['#10b981', '#f59e0b', '#312e81', '#3b82f6', '#ec4899'];

function ConfettiBurst() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${(i * 3.7) % 100}%`,
        delay: `${(i % 7) * 0.12}s`,
        duration: `${2.2 + (i % 4) * 0.35}s`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 8 + (i % 4) * 2,
      })),
    []
  );

  return (
    <div className="confetti-container" aria-hidden="true">
      {pieces.map((p) => (
        <div
          key={p.id}
          className="confetti-piece"
          style={{
            left: p.left,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        />
      ))}
    </div>
  );
}

function ReadinessScoreRing({ passedCount, totalCount, overall, t }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const ratio = totalCount > 0 ? passedCount / totalCount : 0;
  const targetOffset = circumference * (1 - ratio);

  const strokeColor =
    overall === 'green'
      ? '#10b981'
      : overall === 'amber'
      ? '#f59e0b'
      : '#dc2626';

  const trackColor =
    overall === 'green'
      ? '#d1fae5'
      : overall === 'amber'
      ? '#fef3c7'
      : '#fee2e2';

  const textColor =
    overall === 'green'
      ? 'text-emerald-700'
      : overall === 'amber'
      ? 'text-amber-700'
      : 'text-red-700';

  return (
    <div className="arch-mask bg-white/90 border-2 border-amber-300/80 px-4 py-3 shadow-[0_10px_22px_-8px_rgba(30,27,75,0.22)]">
      <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth="9"
          />
          <motion.circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-xl font-extrabold leading-none ${textColor}`}>
            {passedCount}/{totalCount}
          </span>
          <span className="text-[9px] font-extrabold uppercase tracking-wide text-slate-500 mt-1">
            {t('result.scoreRingLabel')}
          </span>
        </div>
      </div>
    </div>
  );
}

function combineStatus(statuses) {
  if (statuses.includes('red')) return 'red';
  if (statuses.includes('amber')) return 'amber';
  return 'green';
}

function DbtJourneyStepper({ checks, overall, t }) {
  const byId = {};
  checks.forEach((c) => {
    byId[c.id] = c.status;
  });

  const stages = [
    {
      key: 'name',
      label: t('result.journey.name'),
      status: combineStatus([byId.name_match || 'green', byId.dob_check || 'green']),
    },
    {
      key: 'bank',
      label: t('result.journey.bank'),
      status: combineStatus([byId.ifsc_check || 'green', byId.account_number || 'green']),
    },
    {
      key: 'npci',
      label: t('result.journey.npci'),
      status: combineStatus([
        byId.aadhaar_seeded || 'green',
        byId.active_12m || 'green',
        byId.own_name || 'green',
        byId.mobile_linked || 'green',
      ]),
    },
    {
      key: 'payout',
      label: t('result.journey.payout'),
      status: overall,
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-left">
      {stages.map((st, idx) => {
        const badgeStyle =
          st.status === 'green'
            ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950 shadow-[0_3px_0_#a7f3d0]'
            : st.status === 'amber'
            ? 'bg-amber-50/90 border-amber-300 text-amber-950 shadow-[0_3px_0_#fde68a]'
            : 'bg-red-50/90 border-red-300 text-red-950 shadow-[0_3px_0_#fecaca]';

        const dotStyle =
          st.status === 'green'
            ? 'bg-gradient-to-br from-emerald-500 to-emerald-700 text-white'
            : st.status === 'amber'
            ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-indigo-950'
            : 'bg-gradient-to-br from-red-500 to-red-700 text-white';

        const Icon =
          st.status === 'green'
            ? FiCheck
            : st.status === 'amber'
            ? FiAlertTriangle
            : FiXCircle;

        return (
          <div
            key={st.key}
            className={`rounded-xl border px-3 py-2.5 flex items-center gap-2 ${badgeStyle}`}
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-bold shadow ${dotStyle}`}
            >
              <Icon className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold opacity-70 uppercase">
                0{idx + 1}
              </div>
              <div className="text-xs font-extrabold truncate">{st.label}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function NameTokenDiffCard({ meta, t }) {
  const tokens = meta?.tokens;
  if (!tokens) return null;

  const matchedSet = new Set(tokens.matched || []);
  const partialSet = new Set(tokens.partial || []);
  const aadhaarList = tokens.aadhaar || [];
  const bankList = tokens.bank || [];
  const scorePct = Math.round((Number(meta?.score) || 0) * 100);

  const classifyToken = (tok, side) => {
    if (matchedSet.has(tok)) {
      return 'bg-gradient-to-b from-emerald-50 to-emerald-100 text-emerald-950 border-emerald-300 shadow-[0_2px_0_#6ee7b7]';
    }
    if (partialSet.has(tok)) {
      return 'bg-gradient-to-b from-amber-50 to-amber-100 text-amber-950 border-amber-300 shadow-[0_2px_0_#fcd34d]';
    }
    const onlyList = side === 'aadhaar' ? tokens.aadhaar_only : tokens.bank_only;
    if (Array.isArray(onlyList) && onlyList.includes(tok)) {
      return 'bg-gradient-to-b from-red-50 to-red-100 text-red-950 border-red-300 shadow-[0_2px_0_#fca5a5]';
    }
    return 'bg-slate-100 text-slate-800 border-slate-300';
  };

  const barColor =
    scorePct >= 95
      ? 'bg-gradient-to-r from-emerald-500 to-emerald-600'
      : scorePct >= 85
      ? 'bg-gradient-to-r from-amber-400 to-amber-600'
      : 'bg-gradient-to-r from-red-500 to-red-600';

  return (
    <div className="mt-2 rounded-2xl bg-sandstone-50/90 border border-amber-200/80 p-3.5 space-y-3 shadow-inner">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-indigo-950">
          {t('result.tokenDiff.title')}
        </span>
        <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-white border border-amber-300 text-indigo-950 shadow-sm">
          {t('result.tokenDiff.similarity')}: {scorePct}%
        </span>
      </div>

      {/* Similarity Bar */}
      <div className="w-full h-2.5 rounded-full bg-white overflow-hidden border border-amber-200/80 shadow-inner">
        <motion.div
          className={`h-full rounded-full ${barColor}`}
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(4, scorePct)}%` }}
          transition={{ duration: 0.7 }}
        />
      </div>

      {/* Side-by-Side Token Lists */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-white/95 rounded-xl border border-amber-200/80 p-3 space-y-1.5 shadow-sm">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {t('result.tokenDiff.aadhaarLabel')}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {aadhaarList.length > 0 ? (
              aadhaarList.map((tok, i) => (
                <span
                  key={`${tok}-${i}`}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold uppercase ${classifyToken(
                    tok,
                    'aadhaar'
                  )}`}
                >
                  {tok}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-400">—</span>
            )}
          </div>
        </div>

        <div className="bg-white/95 rounded-xl border border-amber-200/80 p-3 space-y-1.5 shadow-sm">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {t('result.tokenDiff.bankLabel')}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {bankList.length > 0 ? (
              bankList.map((tok, i) => (
                <span
                  key={`${tok}-${i}`}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold uppercase ${classifyToken(
                    tok,
                    'bank'
                  )}`}
                >
                  {tok}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-400">—</span>
            )}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 font-medium">
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          {t('result.tokenDiff.legendExact')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          {t('result.tokenDiff.legendPartial')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
          {t('result.tokenDiff.legendUnmatched')}
        </span>
      </div>
    </div>
  );
}

function VerifiedBranchCard({ meta, t }) {
  if (!meta?.branch_verified || !meta?.branch) return null;
  return (
    <div className="mt-2 rounded-2xl bg-emerald-50/90 border border-emerald-300 p-3 space-y-1.5 shadow-sm">
      <div className="flex items-start gap-2 text-xs font-bold text-emerald-950">
        <FiMapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <span className="uppercase text-[10px] tracking-wider text-emerald-700 block">
            {t('result.branchVerifiedTitle')}
          </span>
          <span>
            {meta.bank_name} — {meta.branch}
            {meta.city ? `, ${meta.city}` : ''}
            {meta.state ? `, ${meta.state}` : ''}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 pl-6">
        {['neft', 'rtgs', 'imps', 'upi'].map(
          (rail) =>
            meta[rail] && (
              <span
                key={rail}
                className="px-2 py-0.5 rounded bg-white border border-emerald-200 text-[10px] font-bold uppercase text-emerald-800"
              >
                {rail}
              </span>
            )
        )}
      </div>
    </div>
  );
}

export default function ResultScreen({
  verdict,
  language,
  statsCount,
  onOpenBankLetter,
  onEditFields,
  onExploreScholarships,
  onRestart,
  t,
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);
  const audioRef = useRef(null);

  const overall = verdict?.overall || 'amber';
  const checks = verdict?.checks || [];
  const passedCount = checks.filter((c) => c.status === 'green').length;
  const issuesCount = checks.length - passedCount;

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
  };

  useEffect(() => {
    return () => stopPlayback();
  }, [verdict, language]);

  const speakWithBrowserTts = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    window.speechSynthesis.cancel();

    const titleText = t(`result.verdictTitles.${overall}`);
    const bodyText =
      verdict?.explanation?.lang === language && verdict?.explanation?.text
        ? verdict.explanation.text
        : t(`result.verdictSubtitles.${overall}`, { count: issuesCount });
    const fullText = `${titleText}. ${bodyText}`;

    const utterance = new SpeechSynthesisUtterance(fullText);
    utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95;

    const voices = window.speechSynthesis.getVoices();
    const targetPrefix = language === 'hi' ? 'hi' : 'en-in';
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(language));
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);

    setIsPlaying(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleToggleAudio = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }

    const audioUrl =
      verdict?.explanation?.lang === language ? verdict?.explanation?.audio_url : null;
    if (audioUrl) {
      try {
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        audio.onended = () => setIsPlaying(false);
        audio.onerror = () => {
          setIsPlaying(false);
          speakWithBrowserTts();
        };
        setIsPlaying(true);
        audio.play().catch(() => {
          setIsPlaying(false);
          speakWithBrowserTts();
        });
        return;
      } catch {
        // Fall through to Web Speech API
      }
    }

    speakWithBrowserTts();
  };

  const shareText = useMemo(() => {
    const issueLines = checks
      .filter((c) => c.status !== 'green')
      .map((c) => {
        const key = `result.checkNames.${c.id}`;
        const translated = t(key);
        const name =
          translated && translated !== key ? translated : c.label || c.id;
        const steps = (c.fix_steps || []).map((s, i) => `  ${i + 1}. ${s}`).join('\n');
        return `• ${name} [${c.status.toUpperCase()}]\n  ${c.found || ''}${steps ? '\n' + steps : ''}`;
      })
      .join('\n\n');

    return [
      `DBT Ready — ${t(`result.statusLabels.${overall}`)} (${passedCount}/${checks.length})`,
      t(`result.verdictTitles.${overall}`),
      '',
      issueLines || t(`result.verdictSubtitles.${overall}`, { count: issuesCount }),
      '',
      t('result.honestScope.ussdTip'),
    ].join('\n');
  }, [checks, overall, passedCount, issuesCount, t]);

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'DBT Ready Pre-Check',
          text: shareText,
        });
        return;
      } catch {
        // User cancelled or unsupported — fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const theme = {
    green: {
      ring: 'bg-gradient-to-br from-emerald-400 to-emerald-700 text-white border-4 border-emerald-100 glow-green',
      badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
      border: 'border-emerald-300',
      Icon: FiCheckCircle,
    },
    amber: {
      ring: 'bg-gradient-to-br from-amber-400 to-amber-600 text-indigo-950 border-4 border-amber-100 glow-amber animate-pulse-slow',
      badge: 'bg-amber-100 text-amber-950 border-amber-300',
      border: 'border-amber-300',
      Icon: FiAlertTriangle,
    },
    red: {
      ring: 'bg-gradient-to-br from-red-500 to-red-700 text-white border-4 border-red-100 glow-red animate-shake',
      badge: 'bg-red-100 text-red-900 border-red-300',
      border: 'border-red-300',
      Icon: FiXCircle,
    },
  }[overall];

  const StatusIcon = theme.Icon;

  return (
    <div className="space-y-6">
      {overall === 'green' && <ConfettiBurst />}

      {/* Top 3D Embossed Verdict Hero Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
        className={`glass-heritage-card carved-corner-frame rounded-3xl border-2 ${theme.border} p-5 sm:p-8 text-center space-y-5`}
      >
        {/* 3D Embossed Verdict Seal + Arch-Carved Readiness Gauge */}
        <div className="flex items-center justify-center gap-5 flex-wrap">
          <motion.div
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 14 }}
            className={`w-24 h-24 rounded-full flex items-center justify-center shadow-xl ${theme.ring}`}
          >
            <StatusIcon className="w-12 h-12" />
          </motion.div>

          <ReadinessScoreRing
            passedCount={passedCount}
            totalCount={checks.length}
            overall={overall}
            t={t}
          />
        </div>

        <div>
          <span
            className={`inline-flex items-center gap-1.5 px-4 py-1 rounded-full text-xs font-extrabold tracking-widest border shadow-sm ${theme.badge}`}
          >
            {t(`result.statusLabels.${overall}`)}
          </span>
        </div>

        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-indigo-950 leading-tight">
          {t(`result.verdictTitles.${overall}`)}
        </h2>

        <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
          {t(`result.verdictSubtitles.${overall}`, { count: issuesCount })}
        </p>

        {/* 4-Stage DBT Journey Stepper */}
        <DbtJourneyStepper checks={checks} overall={overall} t={t} />

        {/* Plain-Language Explanation (guarded by active language) */}
        {verdict?.explanation?.lang === language && verdict?.explanation?.text && (
          <div className="text-left rounded-2xl bg-indigo-50/85 border border-indigo-200 p-4 text-sm text-indigo-950 whitespace-pre-line leading-relaxed shadow-inner">
            {verdict.explanation.text}
          </div>
        )}

        {/* Primary 3D Tactile Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <button
            type="button"
            onClick={handleToggleAudio}
            className={`inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-xl font-extrabold text-sm ${
              isPlaying ? 'btn-3d-gold' : 'btn-3d-indigo'
            }`}
          >
            {isPlaying ? <FiVolumeX className="w-4 h-4" /> : <FiVolume2 className="w-4 h-4" />}
            <span>{isPlaying ? t('result.stopAudioBtn') : t('result.listenBtn')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenBankLetter}
            className="btn-3d-gold inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-xl font-extrabold text-sm"
          >
            <FiFileText className="w-4 h-4" />
            <span>{t('result.bankLetterBtn')}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-xl border border-amber-300 bg-white hover:bg-amber-50 active:translate-y-0.5 text-indigo-950 font-bold text-sm shadow-[0_3px_0_#fde68a] transition-all"
          >
            {copiedToast ? (
              <>
                <FiCheck className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700">{t('result.copiedToast')}</span>
              </>
            ) : (
              <>
                <FiShare2 className="w-4 h-4 text-amber-700" />
                <span>{t('result.shareBtn')}</span>
              </>
            )}
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-3d-emerald inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-xl font-extrabold text-sm"
          >
            <FiMessageCircle className="w-4 h-4" />
            <span>{t('result.whatsappBtn')}</span>
          </a>
        </div>
      </motion.div>

      <CarvedArchDivider label={t('result.checksTitle')} />

      {/* Detailed Check Breakdown */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-display font-extrabold text-lg text-indigo-950">
            {t('result.checksTitle')}
          </h3>
          <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-indigo-950 text-amber-200 border border-amber-300/40">
            {t('result.passedCount', { passed: passedCount, total: checks.length })}
          </span>
        </div>

        <div className="space-y-3.5">
          {checks.map((check, idx) => {
            const cStatus = check.status || 'amber';
            const cardStyle =
              cStatus === 'green'
                ? 'border-emerald-200'
                : cStatus === 'amber'
                ? 'border-amber-300 bg-amber-50/50'
                : 'border-red-300 bg-red-50/50';

            const Icon =
              cStatus === 'green'
                ? FiCheckCircle
                : cStatus === 'amber'
                ? FiAlertTriangle
                : FiXCircle;

            const iconColor =
              cStatus === 'green'
                ? 'text-emerald-600'
                : cStatus === 'amber'
                ? 'text-amber-600'
                : 'text-red-600';

            const key = `result.checkNames.${check.id}`;
            const translatedName = t(key);
            const checkTitle =
              translatedName && translatedName !== key
                ? translatedName
                : check.label || check.id;

            return (
              <motion.div
                key={check.id || idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className={`glass-heritage-card carved-corner-frame rounded-2xl border-2 p-4 sm:p-5 space-y-2.5 ${cardStyle}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Icon className={`w-6 h-6 shrink-0 mt-0.5 ${iconColor}`} />
                    <div>
                      <h4 className="font-extrabold text-indigo-950 text-sm sm:text-base">
                        {checkTitle}
                      </h4>
                      {check.found && (
                        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                          <span className="font-bold text-slate-800">
                            {t('result.foundLabel')}{' '}
                          </span>
                          {check.found}
                        </p>
                      )}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase shrink-0 border ${
                      cStatus === 'green'
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                        : cStatus === 'amber'
                        ? 'bg-amber-100 text-amber-950 border-amber-300'
                        : 'bg-red-100 text-red-900 border-red-300'
                    }`}
                  >
                    {cStatus}
                  </span>
                </div>

                {/* Visual Side-by-Side Name Token Diff Card */}
                {check.id === 'name_match' && check.meta?.tokens && (
                  <NameTokenDiffCard meta={check.meta} t={t} />
                )}

                {/* Live Verified RBI Branch Card */}
                {check.id === 'ifsc_check' && check.meta?.branch_verified && (
                  <VerifiedBranchCard meta={check.meta} t={t} />
                )}

                {cStatus !== 'green' &&
                  Array.isArray(check.fix_steps) &&
                  check.fix_steps.length > 0 && (
                    <div className="pl-9 pt-1 space-y-1.5">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-indigo-950">
                        {t('result.fixStepsLabel')}
                      </div>
                      <ol className="list-decimal pl-4 space-y-1 text-xs sm:text-sm text-slate-800">
                        {check.fix_steps.map((step, sIdx) => (
                          <li key={sIdx} className="leading-relaxed">
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Post-Verification Eligible Scholarships CTA */}
      {onExploreScholarships && (
        <div
          className={`rounded-3xl border-2 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_12px_26px_-10px_rgba(30,27,75,0.22)] ${
            overall === 'green'
              ? 'bg-gradient-to-br from-emerald-50 via-white to-amber-50/70 border-emerald-300'
              : 'glass-heritage-card border-amber-300/80'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-md ${
                overall === 'green'
                  ? 'bg-gradient-to-br from-emerald-500 to-emerald-700 text-white'
                  : 'bg-gradient-to-br from-indigo-700 to-indigo-950 text-amber-200 border border-amber-300/50'
              }`}
            >
              <FiAward className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-display font-extrabold text-indigo-950 text-base sm:text-lg">
                {overall === 'green'
                  ? t('result.scholarshipsCtaGreenTitle')
                  : t('result.scholarshipsCtaWarnTitle')}
              </h4>
              <p className="text-xs sm:text-sm text-slate-700 mt-0.5 leading-relaxed">
                {overall === 'green'
                  ? t('result.scholarshipsCtaGreenDesc')
                  : t('result.scholarshipsCtaWarnDesc')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopPlayback();
              onExploreScholarships();
            }}
            className="btn-3d-emerald w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl font-extrabold text-sm shrink-0"
          >
            <span>{t('result.scholarshipsCtaBtn')}</span>
            <FiArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Honest Scope & Official Check Box */}
      <div className="glass-heritage-card carved-corner-frame rounded-3xl border-2 border-amber-300/80 p-5 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-700 to-indigo-950 text-amber-200 border border-amber-300/60 flex items-center justify-center shrink-0">
            <FiShield className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-extrabold text-indigo-950 text-sm sm:text-base">
              {t('result.honestScope.title')}
            </h4>
            <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">
              {t('result.honestScope.description')}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs sm:text-sm font-bold text-indigo-950">
          📱 {t('result.honestScope.ussdTip')}
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <a
            href="https://myaadhaar.uidai.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-3d-indigo inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl text-xs font-bold"
          >
            <span>{t('result.honestScope.uidaiLinkText')}</span>
            <FiExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href="https://scholarships.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl border border-amber-300 bg-white text-indigo-950 text-xs font-bold hover:bg-amber-50 shadow-[0_3px_0_#fde68a] transition-all"
          >
            <span>{t('result.honestScope.nspLinkText')}</span>
            <FiExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Edit & Re-Check + Check Another Student + Real Stats Counter */}
      <div className="flex flex-col items-center gap-3 pt-2">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
          {onEditFields && (
            <button
              type="button"
              onClick={() => {
                stopPlayback();
                onEditFields();
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[52px] rounded-2xl border-2 border-amber-300 bg-white hover:bg-amber-50 active:translate-y-0.5 text-indigo-950 font-extrabold text-base shadow-[0_4px_0_#fde68a] transition-all"
            >
              <FiEdit2 className="w-4 h-4 text-amber-700" />
              <span>{t('result.editRecheckBtn')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              stopPlayback();
              onRestart();
            }}
            className="btn-3d-indigo w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 min-h-[52px] rounded-2xl font-extrabold text-base"
          >
            <FiRefreshCw className="w-4 h-4" />
            <span>{t('result.checkAnotherBtn')}</span>
          </button>
        </div>

        {typeof statsCount === 'number' && statsCount > 0 && (
          <p className="text-xs font-bold text-slate-500">
            {t('app.studentCounter', { count: statsCount })}
          </p>
        )}
      </div>
    </div>
  );
}
