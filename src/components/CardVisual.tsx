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
  onMouseEnter?: () => void;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CardVisualProps['size']>, string> = {
  xs: 'w-16 h-24 rounded-xl',
  sm: 'w-26 sm:w-28 h-40 sm:h-42 rounded-2xl',
  md: 'w-32 sm:w-36 h-48 sm:h-52 rounded-2xl',
  lg: 'w-40 h-58 rounded-2xl',
};

const CardHeaderIcon: React.FC<{ type: CardType }> = ({ type }) => {
  switch (type) {
    case 'exploding_kitten':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" fill="currentColor" aria-hidden="true">
          <circle cx="9" cy="12" r="6" />
          <path d="M13 6L17 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'defuse':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" fill="currentColor" aria-hidden="true">
          <path d="M10 2L17 5V10C17 14.5 13.8 17.5 10 18.5C6.2 17.5 3 14.5 3 10V5L10 2Z" />
        </svg>
      );
    case 'nope':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <circle cx="10" cy="10" r="7" />
          <line x1="5" y1="5" x2="15" y2="15" />
        </svg>
      );
    case 'attack':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" fill="currentColor" aria-hidden="true">
          <polygon points="11,1 4,11 9.5,11 8.5,19 16,9 10.5,9" />
        </svg>
      );
    case 'skip':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" fill="currentColor" aria-hidden="true">
          <polygon points="3,4 11,10 3,16" />
          <polygon points="10,4 18,10 10,16" />
        </svg>
      );
    case 'favor':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" fill="currentColor" aria-hidden="true">
          <path d="M10 17.5L3.5 11C1.8 9.2 1.8 6.3 3.6 4.6C5.3 3 8 3.2 9.6 5L10 5.5L10.4 5C12 3.2 14.7 3 16.4 4.6C18.2 6.3 18.2 9.2 16.5 11L10 17.5Z" />
        </svg>
      );
    case 'shuffle':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M2 6H6L14 14H18M2 14H6L14 6H18" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'see_the_future':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" fill="currentColor" aria-hidden="true">
          <path d="M1 10C3.5 5.5 6.8 4 10 4C13.2 4 16.5 5.5 19 10C16.5 14.5 13.2 16 10 16C6.8 16 3.5 14.5 1 10ZM10 13C11.7 13 13 11.7 13 10C13 8.3 11.7 7 10 7C8.3 7 7 8.3 7 10C7 11.7 8.3 13 10 13Z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" fill="currentColor" aria-hidden="true">
          <circle cx="6" cy="7" r="2" />
          <circle cx="10" cy="5.5" r="2" />
          <circle cx="14" cy="7" r="2" />
          <ellipse cx="10" cy="13" rx="4.5" ry="3.8" />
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
  onMouseEnter,
  className = '',
}) => {
  const meta = CARD_CATALOG[type];
  const artUrl = CARD_ARTWORK_URLS[type];
  const [imgFailed, setImgFailed] = useState(false);

  const isXs = size === 'xs';
  const isSm = size === 'sm';
  const InteractiveTag = onClick ? 'button' : 'div';

  return (
    <InteractiveTag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      disabled={onClick ? disabled : undefined}
      title={`${meta.name}: ${meta.shortDesc}`}
      className={`group relative flex flex-col overflow-hidden bg-[#FFFDF7] text-[#1C1917] p-1.5 border-2 text-left select-none transition-transform duration-150 ease-out ${SIZE_CLASSES[size]} ${
        selected
          ? '-translate-y-4 border-amber-400 shadow-[0_14px_30px_rgba(251,191,36,0.42)] ring-2 ring-amber-300'
          : highlight
          ? 'border-amber-300 shadow-[0_8px_20px_rgba(0,0,0,0.45)] hover:-translate-y-2'
          : 'border-[#E7DFCE] shadow-[0_6px_16px_rgba(0,0,0,0.38)]'
      } ${onClick && !disabled ? 'cursor-pointer hover:-translate-y-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400' : ''} ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${className}`}
    >
      {/* Cute Colored Header Ribbon */}
      <div
        className="flex items-center gap-1.5 px-2 py-1 rounded-t-xl text-white shrink-0 shadow-xs"
        style={{ backgroundColor: meta.accentHex }}
      >
        {!isXs && <CardHeaderIcon type={type} />}
        <span className={`font-extrabold tracking-tight truncate ${isXs ? 'text-[9px]' : isSm ? 'text-[11px]' : 'text-xs'}`}>
          {meta.name}
        </span>
      </div>

      {/* Artwork Window */}
      <div className="relative flex-1 w-full bg-white border-x border-[#EFE7D6] overflow-hidden flex items-center justify-center p-1">
        {artUrl && !imgFailed ? (
          <img
            src={artUrl}
            alt={meta.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain rounded-lg"
            draggable={false}
          />
        ) : (
          <div className="text-xs font-bold text-stone-400 text-center px-1">{meta.name}</div>
        )}
      </div>

      {/* Footer Strip */}
      {!isXs && (
        <div
          className="px-2 py-1 rounded-b-xl border-t border-[#EFE7D6] bg-[#FAF4E8] shrink-0"
        >
          {isSm ? (
            <div
              className="text-[9px] font-bold tracking-wide text-center truncate"
              style={{ color: meta.accentHex }}
            >
              {meta.badgeText}
            </div>
          ) : (
            <p className="text-[10px] leading-snug text-[#44403C] line-clamp-2 font-medium">
              {meta.shortDesc}
            </p>
          )}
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
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-[#FFFDF7] p-1.5 border-2 shadow-[0_10px_24px_rgba(0,0,0,0.48)] transition-transform duration-150 ${SIZE_CLASSES[size]} ${
        active
          ? 'cursor-pointer hover:-translate-y-1.5 border-amber-400 ring-2 ring-amber-400/55'
          : 'border-[#F5D0C5]'
      }`}
    >
      <div className="w-full h-full rounded-xl bg-[radial-gradient(circle_at_center,#E11D48_0%,#881337_100%)] border border-rose-300/40 flex flex-col items-center justify-center p-2">
        {/* Cute Peeking Cat Emblem */}
        <svg viewBox="0 0 72 72" className="w-12 h-12" fill="none" aria-hidden="true">
          <path d="M18 30 L16 14 L29 22 Z" fill="#FFFBEB" stroke="#4C0519" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M54 30 L56 14 L43 22 Z" fill="#FFFBEB" stroke="#4C0519" strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="36" cy="39" rx="20" ry="16" fill="#FFFBEB" stroke="#4C0519" strokeWidth="2.5" />
          <circle cx="28.5" cy="38" r="2.8" fill="#4C0519" />
          <circle cx="27.7" cy="37" r="1" fill="#FFFFFF" />
          <circle cx="43.5" cy="38" r="2.8" fill="#4C0519" />
          <circle cx="42.7" cy="37" r="1" fill="#FFFFFF" />
          <ellipse cx="22.5" cy="42" rx="3" ry="1.8" fill="#FDA4AF" />
          <ellipse cx="49.5" cy="42" rx="3" ry="1.8" fill="#FDA4AF" />
          <path d="M31.5 43 Q33.8 45.5 36 43 Q38.2 45.5 40.5 43" stroke="#4C0519" strokeWidth="2" strokeLinecap="round" />
        </svg>
        {label && (
          <span className="mt-1.5 text-[10px] font-extrabold tracking-wide text-amber-200 text-center">
            {label}
          </span>
        )}
      </div>
    </Tag>
  );
};
