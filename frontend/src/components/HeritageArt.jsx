import React, { useId, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { FiCheckCircle, FiLock, FiShield, FiMapPin } from 'react-icons/fi';

/**
 * Custom multi-layered 3D emblem featuring:
 * - 8-petal glowing Lotus halo
 * - Cusped Indian Mehrab / Torana arch frame
 * - Fluted pillar pedestal
 * - 3D bevelled Gold & Royal Indigo Shield with Rupee + Checkmark seal
 */
export function DbtShieldLogo3D({ size = 44, animated = true, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const goldGrad = `gold-${uid}`;
  const indigoGrad = `indigo-${uid}`;
  const haloGrad = `halo-${uid}`;
  const shadowId = `shadow-${uid}`;

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      whileHover={animated ? { scale: 1.06, rotate: -2 } : undefined}
      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={haloGrad} cx="50%" cy="48%" r="50%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.55" />
          <stop offset="65%" stopColor="#F59E0B" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={goldGrad} x1="15" y1="8" x2="85" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="35%" stopColor="#FBBF24" />
          <stop offset="72%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id={indigoGrad} x1="25" y1="22" x2="76" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4338CA" />
          <stop offset="50%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#141136" />
        </linearGradient>
        <filter id={shadowId} x="-15%" y="-15%" width="130%" height="135%">
          <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#141136" floodOpacity="0.45" />
        </filter>
      </defs>

      {/* Ambient Lotus Aura */}
      <circle cx="50" cy="50" r="47" fill={`url(#${haloGrad})`} />

      {/* 8-Petal Lotus Crown Behind Arch */}
      <g opacity="0.88">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <path
            key={angle}
            d="M50 11 C54 19, 54 27, 50 32 C46 27, 46 19, 50 11 Z"
            fill={`url(#${goldGrad})`}
            opacity={angle % 90 === 0 ? '0.9' : '0.58'}
            transform={`rotate(${angle} 50 50)`}
          />
        ))}
      </g>

      {/* Cusped Mehrab / Torana Outer Arch */}
      <path
        d="M50 14 C57 18, 63 20, 69 25 C75 31, 78 40, 78 52 L78 78 L22 78 L22 52 C22 40, 25 31, 31 25 C37 20, 43 18, 50 14 Z"
        fill="rgba(30, 27, 75, 0.42)"
        stroke={`url(#${goldGrad})`}
        strokeWidth="2.2"
      />

      {/* Fluted Ashoka-Inspired Pillar Pedestal Base */}
      <rect x="26" y="78" width="48" height="5" rx="2.5" fill={`url(#${goldGrad})`} />
      <rect x="33" y="84" width="34" height="4" rx="2" fill={`url(#${goldGrad})`} opacity="0.85" />
      <line x1="38" y1="78" x2="38" y2="83" stroke="#78350F" strokeWidth="1" />
      <line x1="50" y1="78" x2="50" y2="83" stroke="#78350F" strokeWidth="1" />
      <line x1="62" y1="78" x2="62" y2="83" stroke="#78350F" strokeWidth="1" />

      {/* 3D Bevelled Shield */}
      <g filter={`url(#${shadowId})`}>
        <path
          d="M50 23 L72 31 V51 C72 64 62.5 73.5 50 78.5 C37.5 73.5 28 64 28 51 V31 L50 23 Z"
          fill={`url(#${indigoGrad})`}
          stroke={`url(#${goldGrad})`}
          strokeWidth="2.8"
        />
        {/* Specular Inner Shield Highlight */}
        <path
          d="M50 26.5 L68 33 V46 C59 42 40 41 32 48 V33 L50 26.5 Z"
          fill="rgba(255,255,255,0.12)"
        />
      </g>

      {/* Gold Rupee Symbol + Verification Arc */}
      <text
        x="43"
        y="59"
        textAnchor="middle"
        fill={`url(#${goldGrad})`}
        fontSize="24"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        ₹
      </text>
      <circle cx="62" cy="57" r="9.5" fill="#10B981" stroke="#FEF3C7" strokeWidth="1.6" />
      <path
        d="M58 57 L60.8 59.8 L66.5 54"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </motion.svg>
  );
}

/**
 * Ultra-subtle geometric Rajasthani Jali / octagonal star-mandala lattice overlay.
 */
export function JaliLatticeOverlay() {
  const uid = useId().replace(/:/g, '');
  const patId = `jali-${uid}`;

  return (
    <div
      className="no-print fixed inset-0 pointer-events-none z-0 opacity-[0.045]"
      aria-hidden="true"
    >
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id={patId} width="64" height="64" patternUnits="userSpaceOnUse">
            <path
              d="M32 4 L40 24 L60 32 L40 40 L32 60 L24 40 L4 32 L24 24 Z"
              fill="none"
              stroke="#92400E"
              strokeWidth="1"
            />
            <circle cx="32" cy="32" r="10" fill="none" stroke="#312E81" strokeWidth="0.9" />
            <circle cx="32" cy="32" r="2.2" fill="#B45309" />
            <path
              d="M0 0 L12 12 M64 0 L52 12 M0 64 L12 52 M64 64 L52 52"
              stroke="#B45309"
              strokeWidth="0.8"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patId})`} />
      </svg>
    </div>
  );
}

/**
 * Sculpted stepwell / temple cusped arch divider with miniature lotus finials.
 */
export function CarvedArchDivider({ label, className = '' }) {
  return (
    <div className={`flex items-center gap-3 py-1 ${className}`}>
      <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-amber-400/70 to-amber-600/80" />
      <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/85 border border-amber-300/80 shadow-sm">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2 C14.5 7, 15 11, 12 14 C9 11, 9.5 7, 12 2 Z M4 10 C8 10, 11 12, 12 15 C8 15, 5 13, 4 10 Z M20 10 C16 10, 13 12, 12 15 C16 15, 19 13, 20 10 Z"
            fill="#D97706"
          />
          <circle cx="12" cy="18" r="2.5" fill="#312E81" />
        </svg>
        {label && (
          <span className="font-crest text-[11px] sm:text-xs font-bold tracking-wider uppercase text-indigo-950">
            {label}
          </span>
        )}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2 C14.5 7, 15 11, 12 14 C9 11, 9.5 7, 12 2 Z M4 10 C8 10, 11 12, 12 15 C8 15, 5 13, 4 10 Z M20 10 C16 10, 13 12, 12 15 C16 15, 19 13, 20 10 Z"
            fill="#D97706"
          />
          <circle cx="12" cy="18" r="2.5" fill="#312E81" />
        </svg>
      </div>
      <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-amber-400/70 to-amber-600/80" />
    </div>
  );
}

/**
 * Minimalist architectural silhouette border (cusped Mehrab arches + domes + pillars).
 */
export function IndianArchSilhouette({ className = '', flip = false }) {
  const uid = useId().replace(/:/g, '');
  const archPat = `arch-sil-${uid}`;

  return (
    <div
      className={`w-full overflow-hidden pointer-events-none select-none ${
        flip ? 'rotate-180' : ''
      } ${className}`}
      aria-hidden="true"
    >
      <svg
        width="100%"
        height="26"
        viewBox="0 0 600 26"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id={archPat} width="60" height="26" patternUnits="userSpaceOnUse">
            <path
              d="M0 26 L0 16 C6 15, 12 10, 18 7 C23 5, 27 3, 30 1 C33 3, 37 5, 42 7 C48 10, 54 15, 60 16 L60 26 Z"
              fill="currentColor"
              opacity="0.22"
            />
            <path
              d="M4 26 L4 17 C9 16, 15 11, 21 8.5 C25 7, 28 5, 30 3.5 C32 5, 35 7, 39 8.5 C45 11, 51 16, 56 17 L56 26"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="1"
              opacity="0.55"
            />
            <circle cx="30" cy="2" r="1.3" fill="#FDE68A" opacity="0.85" />
          </pattern>
        </defs>
        <rect width="600" height="26" fill={`url(#${archPat})`} />
      </svg>
    </div>
  );
}

/**
 * Reusable 3D perspective card with spring pointer parallax tilt & specular radial sheen.
 */
export function Interactive3DCard({
  children,
  className = '',
  intensity = 7,
  onClick,
  as = 'div',
}) {
  const cardRef = useRef(null);
  const [sheen, setSheen] = useState({ x: 50, y: 20, active: false });

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const smoothX = useSpring(mx, { stiffness: 220, damping: 20 });
  const smoothY = useSpring(my, { stiffness: 220, damping: 20 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [intensity, -intensity]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-intensity, intensity]);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mx.set(px - 0.5);
    my.set(py - 0.5);
    setSheen({ x: Math.round(px * 100), y: Math.round(py * 100), active: true });
  };

  const handleMouseLeave = () => {
    mx.set(0);
    my.set(0);
    setSheen((prev) => ({ ...prev, active: false }));
  };

  const MotionTag = as === 'button' ? motion.button : motion.div;

  return (
    <div className="perspective-1100 h-full">
      <MotionTag
        ref={cardRef}
        type={as === 'button' ? 'button' : undefined}
        onClick={onClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        whileTap={onClick ? { scale: 0.985, y: 2 } : undefined}
        className={`relative transition-shadow duration-300 ${className}`}
      >
        {/* Specular Light Sheen Overlay */}
        <div
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: sheen.active ? 1 : 0,
            background: `radial-gradient(circle at ${sheen.x}% ${sheen.y}%, rgba(254, 243, 199, 0.34), transparent 55%)`,
          }}
        />
        {children}
      </MotionTag>
    </div>
  );
}

/**
 * 3D Spatial Hero Centerpiece rendered inside a carved Golden Mehrab Arch frame:
 * - Floating 3D Gold DBT Medallion
 * - Layered 3D Glass Aadhaar & Bank Passbook cards
 * - Animated golden light bridge + floating verification micro-badges
 */
export function FloatingHero3DShowcase({ t }) {
  return (
    <div className="relative mx-auto w-full max-w-[340px] sm:max-w-[360px] perspective-1100 py-2">
      {/* Carved Golden Mehrab Arch Frame */}
      <div className="relative arch-mask border-2 border-amber-300/60 bg-gradient-to-b from-indigo-950/75 via-indigo-900/55 to-indigo-950/85 backdrop-blur-xl p-4 pt-6 pb-5 shadow-[0_24px_48px_-12px_rgba(15,12,41,0.65)] overflow-hidden">
        {/* Inner Arch Filigree Line */}
        <div className="pointer-events-none absolute inset-2 arch-mask border border-amber-200/25" />

        {/* Ambient Golden Glow Orb */}
        <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-44 h-44 rounded-full bg-amber-400/20 blur-2xl" />

        {/* Top Floating 3D Gold DBT Medallion */}
        <div className="relative z-10 flex flex-col items-center mb-3">
          <div className="relative flex items-center justify-center">
            <div className="w-16 h-16 rounded-full border border-dashed border-amber-300/55 animate-orbit-slow" />
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute w-12 h-12 rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 border-2 border-amber-100 shadow-[0_8px_18px_rgba(245,158,11,0.45)] flex items-center justify-center"
            >
              <span className="font-crest font-extrabold text-indigo-950 text-lg">₹</span>
            </motion.div>
          </div>
          <span className="mt-1.5 px-3 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-300/40 text-emerald-200 text-[10px] font-extrabold tracking-widest uppercase">
            {t('showcase.medallion')}
          </span>
        </div>

        {/* Layered 3D Glass Card Stack */}
        <div className="relative z-10 space-y-2.5">
          {/* Card 1: 3D Glass Aadhaar Card */}
          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            className="rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 p-3 text-left shadow-[0_12px_24px_-8px_rgba(0,0,0,0.4)]"
            style={{ transform: 'rotate(-1.5deg)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                {t('showcase.aadhaarTitle')}
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/25 text-emerald-200 border border-emerald-400/30">
                <FiCheckCircle className="w-3 h-3" />
                {t('showcase.badgeNameMatch')}
              </span>
            </div>
            <div className="mt-1.5 font-bold text-sm text-white tracking-wide">
              {t('showcase.aadhaarName')}
            </div>
            <div className="mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-400/20 border border-amber-300/35 text-[10px] font-mono text-amber-100">
              <FiLock className="w-2.5 h-2.5 text-amber-300" />
              {t('showcase.aadhaarUid')}
            </div>
          </motion.div>

          {/* Animated NPCI / RBI Light Bridge */}
          <div className="flex items-center justify-center gap-2 py-0.5">
            <span className="h-[2px] w-10 bg-gradient-to-r from-transparent via-amber-300 to-amber-400 animate-pulse" />
            <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/50 text-[10px] font-bold text-amber-100 shadow-inner flex items-center gap-1">
              <FiShield className="w-3 h-3 text-emerald-300" />
              {t('showcase.npciBridge')}
            </span>
            <span className="h-[2px] w-10 bg-gradient-to-l from-transparent via-amber-300 to-amber-400 animate-pulse" />
          </div>

          {/* Card 2: 3D Glass Bank Passbook */}
          <motion.div
            animate={{ y: [0, 4, 0] }}
            transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
            className="rounded-2xl bg-white/15 backdrop-blur-md border border-amber-200/30 p-3 text-left shadow-[0_12px_24px_-8px_rgba(0,0,0,0.4)]"
            style={{ transform: 'rotate(1.5deg)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                {t('showcase.passbookTitle')}
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-200">
                <FiLock className="w-2.5 h-2.5" />
                {t('showcase.badgePrivacy')}
              </span>
            </div>
            <div className="mt-1.5 font-bold text-sm text-white tracking-wide">
              {t('showcase.aadhaarName')}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-[11px] font-mono text-amber-200">
              <FiMapPin className="w-3 h-3 text-emerald-300 shrink-0" />
              <span>{t('showcase.badgeIfsc')}</span>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
