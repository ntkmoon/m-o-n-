import React, { useState } from 'react';
import { CARD_ARTWORK_URLS } from '../lib/cardArtwork.ts';
import { CARD_CATALOG, type CardType } from '../shared/types.ts';

interface CardVisualProps {
  type: CardType;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  selected?: boolean;
  disabled?: boolean;
  highlight?: boolean;
  onClick?: () => void;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CardVisualProps['size']>, string> = {
  xs: 'w-16 h-24 rounded-lg',
  sm: 'w-24 h-36 rounded-xl',
  md: 'w-32 h-46 rounded-xl',
  lg: 'w-40 h-56 rounded-2xl',
};

const FallbackVectorArt: React.FC<{ type: CardType }> = ({ type }) => {
  switch (type) {
    case 'exploding_kitten':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <circle cx="50" cy="56" r="28" fill="#1C1917" />
          <path d="M50 28 C54 16, 68 16, 72 22" stroke="#D97706" strokeWidth="4" fill="none" strokeLinecap="round" />
          <polygon points="74,14 78,22 86,20 80,27 84,35 76,30 69,34 72,26 66,20 74,20" fill="#F59E0B" />
          <circle cx="42" cy="54" r="4" fill="#FEF3C7" />
          <circle cx="58" cy="54" r="4" fill="#FEF3C7" />
          <path d="M44 64 Q50 70 56 64" stroke="#DC2626" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'defuse':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <rect x="26" y="34" width="48" height="36" rx="10" fill="#059669" />
          <path d="M40 34 V24 H60 V34" stroke="#064E3B" strokeWidth="5" fill="none" />
          <path d="M50 42 V62 M40 52 H60" stroke="#ECFDF5" strokeWidth="6" strokeLinecap="round" />
        </svg>
      );
    case 'nope':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <circle cx="50" cy="50" r="30" fill="#FEE2E2" stroke="#B91C1C" strokeWidth="8" />
          <line x1="29" y1="29" x2="71" y2="71" stroke="#B91C1C" strokeWidth="8" strokeLinecap="round" />
        </svg>
      );
    case 'attack':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <polygon points="56,14 28,54 49,54 42,86 74,44 52,44" fill="#D97706" stroke="#78350F" strokeWidth="3" strokeLinejoin="round" />
        </svg>
      );
    case 'skip':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <circle cx="50" cy="50" r="32" fill="#EFF6FF" stroke="#2563EB" strokeWidth="4" />
          <path d="M30 56 C30 34, 64 34, 68 52" stroke="#2563EB" strokeWidth="6" fill="none" strokeLinecap="round" />
          <polygon points="72,42 74,60 56,54" fill="#2563EB" />
        </svg>
      );
    case 'favor':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <rect x="24" y="38" width="52" height="38" rx="6" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="4" />
          <path d="M24 52 H76 M50 38 V76" stroke="#7C3AED" strokeWidth="4" />
          <path d="M50 38 C40 24, 28 32, 42 38 C50 38, 60 24, 72 32 C62 38, 50 38, 50 38Z" fill="#A78BFA" stroke="#7C3AED" strokeWidth="3" />
        </svg>
      );
    case 'shuffle':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <path d="M22 36 H38 L62 64 H78" stroke="#B45309" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M22 64 H38 L62 36 H78" stroke="#D97706" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <polygon points="74,28 86,36 74,44" fill="#D97706" />
          <polygon points="74,56 86,64 74,72" fill="#B45309" />
        </svg>
      );
    case 'see_the_future':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <path d="M16 50 Q50 20 84 50 Q50 80 16 50Z" fill="#CCFBF1" stroke="#0F766E" strokeWidth="4" />
          <circle cx="50" cy="50" r="13" fill="#0F766E" />
          <circle cx="54" cy="46" r="4" fill="#F0FDFA" />
        </svg>
      );
    case 'cat_taco':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <path d="M18 66 A32 32 0 0 1 82 66 Z" fill="#FACC15" stroke="#854D0E" strokeWidth="4" />
          <circle cx="50" cy="44" r="14" fill="#FDE68A" stroke="#854D0E" strokeWidth="3" />
          <polygon points="38,34 42,22 48,32" fill="#FDE68A" stroke="#854D0E" strokeWidth="2.5" />
          <polygon points="62,34 58,22 52,32" fill="#FDE68A" stroke="#854D0E" strokeWidth="2.5" />
          <circle cx="45" cy="43" r="2" fill="#451A03" />
          <circle cx="55" cy="43" r="2" fill="#451A03" />
        </svg>
      );
    case 'cat_melon':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <path d="M20 56 A30 30 0 0 0 80 56 Z" fill="#16A34A" stroke="#14532D" strokeWidth="3" />
          <path d="M25 56 A25 25 0 0 0 75 56 Z" fill="#FB7185" />
          <circle cx="50" cy="44" r="13" fill="#BBF7D0" stroke="#14532D" strokeWidth="3" />
          <circle cx="45" cy="43" r="2" fill="#14532D" />
          <circle cx="55" cy="43" r="2" fill="#14532D" />
        </svg>
      );
    case 'cat_potato':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <ellipse cx="50" cy="54" rx="28" ry="22" fill="#D97706" stroke="#78350F" strokeWidth="4" />
          <polygon points="32,36 36,22 44,33" fill="#D97706" stroke="#78350F" strokeWidth="3" />
          <polygon points="68,36 64,22 56,33" fill="#D97706" stroke="#78350F" strokeWidth="3" />
          <circle cx="42" cy="52" r="2.6" fill="#451A03" />
          <circle cx="58" cy="52" r="2.6" fill="#451A03" />
          <path d="M44 60 Q50 64 56 60" stroke="#451A03" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'cat_rainbow':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <path d="M20 66 A30 30 0 0 1 80 66" stroke="#E11D48" strokeWidth="6" fill="none" />
          <path d="M26 66 A24 24 0 0 1 74 66" stroke="#F59E0B" strokeWidth="6" fill="none" />
          <path d="M32 66 A18 18 0 0 1 68 66" stroke="#10B981" strokeWidth="6" fill="none" />
          <circle cx="50" cy="48" r="14" fill="#FFF1F2" stroke="#9F1239" strokeWidth="3" />
          <circle cx="45" cy="47" r="2.2" fill="#4C0519" />
          <circle cx="55" cy="47" r="2.2" fill="#4C0519" />
        </svg>
      );
    case 'cat_beard':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <circle cx="50" cy="44" r="18" fill="#E2E8F0" stroke="#334155" strokeWidth="3.5" />
          <polygon points="34,32 36,18 45,27" fill="#E2E8F0" stroke="#334155" strokeWidth="3" />
          <polygon points="66,32 64,18 55,27" fill="#E2E8F0" stroke="#334155" strokeWidth="3" />
          <path d="M34 52 C34 78, 66 78, 66 52 Z" fill="#475569" stroke="#1E293B" strokeWidth="3" />
          <circle cx="44" cy="42" r="2.4" fill="#0F172A" />
          <circle cx="56" cy="42" r="2.4" fill="#0F172A" />
        </svg>
      );
  }
};

export const CardVisual: React.FC<CardVisualProps> = ({
  type,
  size = 'md',
  selected = false,
  disabled = false,
  highlight = false,
  onClick,
  className = '',
}) => {
  const meta = CARD_CATALOG[type];
  const artUrl = CARD_ARTWORK_URLS[type];
  const [imgFailed, setImgFailed] = useState(false);

  const isCompact = size === 'xs' || size === 'sm';
  const InteractiveTag = onClick ? 'button' : 'div';

  return (
    <InteractiveTag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      disabled={onClick ? disabled : undefined}
      title={`${meta.name}: ${meta.shortDesc}`}
      className={`group relative flex flex-col overflow-hidden bg-[#FAF8F4] text-[#1C1917] border-2 text-left select-none transition-transform duration-150 ease-out ${SIZE_CLASSES[size]} ${
        selected
          ? '-translate-y-4 border-amber-400 shadow-[0_14px_28px_rgba(245,158,11,0.35)] ring-2 ring-amber-300'
          : highlight
          ? 'border-amber-400/80 shadow-[0_8px_20px_rgba(0,0,0,0.45)] hover:-translate-y-2'
          : 'border-[#D6CFC2] shadow-[0_6px_16px_rgba(0,0,0,0.4)]'
      } ${onClick && !disabled ? 'cursor-pointer hover:-translate-y-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400' : ''} ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${className}`}
    >
      <div
        className="flex items-center justify-between px-2 py-1 text-white shrink-0"
        style={{ backgroundColor: meta.accentHex }}
      >
        <span className={`font-bold tracking-tight truncate ${isCompact ? 'text-[10px]' : 'text-xs'}`}>
          {meta.name}
        </span>
      </div>

      <div className="relative flex-1 w-full bg-[#F5F0E6] overflow-hidden flex items-center justify-center p-1">
        {artUrl && !imgFailed ? (
          <img
            src={artUrl}
            alt={meta.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover rounded"
            draggable={false}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-1.5">
            <FallbackVectorArt type={type} />
          </div>
        )}
      </div>

      {!isCompact && (
        <div className="px-2 py-1.5 bg-[#FAF8F4] border-t border-[#E5DEC9] shrink-0">
          <p className="text-[10px] leading-tight text-[#44403C] line-clamp-2 font-medium">
            {meta.shortDesc}
          </p>
        </div>
      )}
    </InteractiveTag>
  );
};

export const CardBack: React.FC<{
  size?: 'xs' | 'sm' | 'md';
  onClick?: () => void;
  active?: boolean;
  label?: string;
}> = ({ size = 'md', onClick, active = false, label }) => {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      disabled={onClick ? !active : undefined}
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-[#7F1D1D] border-2 border-[#FCA5A5]/40 shadow-[0_10px_22px_rgba(0,0,0,0.5)] transition-transform duration-150 ${SIZE_CLASSES[size]} ${
        active
          ? 'cursor-pointer hover:-translate-y-1.5 border-amber-400 ring-2 ring-amber-400/50'
          : ''
      }`}
    >
      <div className="absolute inset-2 rounded-lg border border-amber-200/30 bg-[radial-gradient(circle_at_center,#991B1B_0%,#450A0A_100%)] flex flex-col items-center justify-center p-2">
        <svg viewBox="0 0 64 64" className="w-10 h-10 text-amber-300" fill="currentColor" aria-hidden="true">
          <path d="M18 22L22 10L30 18H34L42 10L46 22C49 27 49 42 32 45C15 42 15 27 18 22Z" />
          <circle cx="26" cy="30" r="2.6" fill="#450A0A" />
          <circle cx="38" cy="30" r="2.6" fill="#450A0A" />
          <path d="M29 36Q32 39 35 36" stroke="#450A0A" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </svg>
        {label && (
          <span className="mt-1 text-[10px] font-bold tracking-wide text-amber-200 text-center">
            {label}
          </span>
        )}
      </div>
    </Tag>
  );
};
