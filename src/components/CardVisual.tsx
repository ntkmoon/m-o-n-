import React, { useState } from 'react';
import { CARD_ARTWORK_URLS } from '../lib/cardArtwork.ts';
import { CARD_CATALOG, type CardType } from '../shared/types.ts';

interface CardVisualProps {
  type: CardType;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  selected?: boolean;
  disabled?: boolean;
  highlight?: boolean;
  showOverlayOnHover?: boolean;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CardVisualProps['size']>, string> = {
  xs: 'w-16 h-24 rounded-xl',
  sm: 'w-24 sm:w-28 h-34 sm:h-38 rounded-2xl',
  md: 'w-32 sm:w-36 h-44 sm:h-48 rounded-2xl',
  lg: 'w-40 h-54 rounded-2xl',
};

const CardCornerIcon: React.FC<{ type: CardType; color: string }> = ({ type, color }) => {
  switch (type) {
    case 'exploding_kitten':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" style={{ color }} fill="currentColor" aria-hidden="true">
          <circle cx="9" cy="12" r="6" />
          <path d="M13 6L17 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'defuse':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" style={{ color }} fill="currentColor" aria-hidden="true">
          <path d="M10 2L17 5V10C17 14.5 13.8 17.5 10 18.5C6.2 17.5 3 14.5 3 10V5L10 2Z" />
        </svg>
      );
    case 'nope':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" style={{ color }} fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <circle cx="10" cy="10" r="7" />
          <line x1="5" y1="5" x2="15" y2="15" />
        </svg>
      );
    case 'attack':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" style={{ color }} fill="currentColor" aria-hidden="true">
          <polygon points="11,1 4,11 9.5,11 8.5,19 16,9 10.5,9" />
        </svg>
      );
    case 'skip':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" style={{ color }} fill="currentColor" aria-hidden="true">
          <polygon points="3,4 11,10 3,16" />
          <polygon points="10,4 18,10 10,16" />
        </svg>
      );
    case 'favor':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" style={{ color }} fill="currentColor" aria-hidden="true">
          <path d="M10 17.5L3.5 11C1.8 9.2 1.8 6.3 3.6 4.6C5.3 3 8 3.2 9.6 5L10 5.5L10.4 5C12 3.2 14.7 3 16.4 4.6C18.2 6.3 18.2 9.2 16.5 11L10 17.5Z" />
        </svg>
      );
    case 'shuffle':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" style={{ color }} fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M2 6H6L14 14H18M2 14H6L14 6H18" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'see_the_future':
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" style={{ color }} fill="currentColor" aria-hidden="true">
          <path d="M1 10C3.5 5.5 6.8 4 10 4C13.2 4 16.5 5.5 19 10C16.5 14.5 13.2 16 10 16C6.8 16 3.5 14.5 1 10ZM10 13C11.7 13 13 11.7 13 10C13 8.3 11.7 7 10 7C8.3 7 7 8.3 7 10C7 11.7 8.3 13 10 13Z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" style={{ color }} fill="currentColor" aria-hidden="true">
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
  showOverlayOnHover = false,
  onClick,
  onMouseEnter,
  onMouseLeave,
  className = '',
}) => {
  const meta = CARD_CATALOG[type];
  const artUrl = CARD_ARTWORK_URLS[type];
  const [imgFailed, setImgFailed] = useState(false);

  const InteractiveTag = onClick ? 'button' : 'div';

  return (
    <InteractiveTag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onFocus={onMouseEnter}
      onBlur={onMouseLeave}
      disabled={onClick ? disabled : undefined}
      aria-label={`${meta.name}: ${meta.shortDesc}`}
      className={`group relative flex flex-col overflow-hidden bg-white p-1.5 border-[3px] text-left select-none transition-transform duration-150 ease-out ${SIZE_CLASSES[size]} ${
        selected
          ? '-translate-y-4 border-amber-400 shadow-[0_14px_26px_rgba(245,158,11,0.35)] ring-2 ring-amber-300'
          : highlight
          ? 'border-amber-300 shadow-[0_8px_18px_rgba(120,90,60,0.18)] hover:-translate-y-2'
          : 'border-[#F1E6D2] shadow-[0_6px_16px_rgba(120,90,60,0.15)]'
      } ${onClick && !disabled ? 'cursor-pointer hover:-translate-y-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400' : ''} ${
        disabled ? 'opacity-55 cursor-not-allowed' : ''
      } ${className}`}
    >
      {/* Slim colored accent top strip (no text) */}
      <div
        className="h-2 w-full rounded-t-lg shrink-0"
        style={{ backgroundColor: meta.accentHex }}
      />

      {/* Pure Artwork Window (no visible name or text) */}
      <div className="relative flex-1 w-full bg-white overflow-hidden flex items-center justify-center p-1">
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
          <div className="flex items-center justify-center">
            <CardCornerIcon type={type} color={meta.accentHex} />
          </div>
        )}

        {/* Tiny corner category symbol (no text) */}
        <span className="pointer-events-none absolute top-1 left-1 w-5 h-5 rounded-full bg-white/90 border border-stone-200/80 flex items-center justify-center shadow-xs">
          <CardCornerIcon type={type} color={meta.accentHex} />
        </span>

        {/* Optional hover overlay (used on Discard Pile / Pick Modals) */}
        {showOverlayOnHover && (
          <div className="pointer-events-none absolute inset-0 rounded-lg bg-[#2D221E]/90 text-white p-2 flex flex-col items-center justify-center text-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150">
            <span className="text-xs font-extrabold text-amber-300 leading-tight">{meta.name}</span>
            <span className="mt-1 text-[10px] leading-snug text-amber-50/95 line-clamp-4">
              {meta.shortDesc}
            </span>
          </div>
        )}
      </div>

      {/* Slim colored accent bottom strip (no text) */}
      <div
        className="h-1.5 w-full rounded-b-lg shrink-0 opacity-85"
        style={{ backgroundColor: meta.accentHex }}
      />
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
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-white p-1.5 border-[3px] shadow-[0_10px_22px_rgba(190,80,100,0.22)] transition-transform duration-150 ${SIZE_CLASSES[size]} ${
        active
          ? 'cursor-pointer hover:-translate-y-1.5 border-amber-400 ring-2 ring-amber-300'
          : 'border-[#FBCFE8]'
      }`}
    >
      <div className="w-full h-full rounded-xl bg-[radial-gradient(circle_at_center,#FB7185_0%,#E11D48_100%)] border border-rose-200/70 flex flex-col items-center justify-center p-2">
        <svg viewBox="0 0 72 72" className="w-12 h-12" fill="none" aria-hidden="true">
          <path d="M18 30 L16 14 L29 22 Z" fill="#FFFBEB" stroke="#881337" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M54 30 L56 14 L43 22 Z" fill="#FFFBEB" stroke="#881337" strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="36" cy="39" rx="20" ry="16" fill="#FFFBEB" stroke="#881337" strokeWidth="2.5" />
          <circle cx="28.5" cy="38" r="2.8" fill="#4C0519" />
          <circle cx="27.7" cy="37" r="1" fill="#FFFFFF" />
          <circle cx="43.5" cy="38" r="2.8" fill="#4C0519" />
          <circle cx="42.7" cy="37" r="1" fill="#FFFFFF" />
          <ellipse cx="22.5" cy="42" rx="3" ry="1.8" fill="#FDA4AF" />
          <ellipse cx="49.5" cy="42" rx="3" ry="1.8" fill="#FDA4AF" />
          <path d="M31.5 43 Q33.8 45.5 36 43 Q38.2 45.5 40.5 43" stroke="#4C0519" strokeWidth="2" strokeLinecap="round" />
        </svg>
        {label && (
          <span className="mt-1.5 text-[10px] font-extrabold tracking-wide text-amber-100 text-center">
            {label}
          </span>
        )}
      </div>
    </Tag>
  );
};
