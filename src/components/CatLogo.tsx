import React from 'react';

interface CatLogoProps {
  size?: number;
  className?: string;
}

export const CatLogo: React.FC<CatLogoProps> = ({ size = 68, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 drop-shadow-[0_6px_14px_rgba(0,0,0,0.4)] ${className}`}
    >
      {/* Cute round badge backdrop */}
      <circle cx="60" cy="64" r="48" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="4" />

      {/* Sparkle fuse sticking out top-right */}
      <path
        d="M84 30 C92 22, 98 20, 104 16"
        stroke="#78350F"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <polygon
        points="106,6 109,13 116,14 111,19 112,26 106,22 99,26 101,19 96,14 103,13"
        fill="#FB7185"
        stroke="#FDE047"
        strokeWidth="1.5"
      />
      <circle cx="95" cy="11" r="2.5" fill="#FDE047" />
      <circle cx="114" cy="28" r="2" fill="#FDE047" />

      {/* Cat Ears */}
      <path
        d="M27 52 L24 22 L49 36 Z"
        fill="#FFFBEB"
        stroke="#292524"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M30 47 L28 29 L43 38 Z" fill="#FDA4AF" />

      <path
        d="M93 52 L96 22 L71 36 Z"
        fill="#FFFBEB"
        stroke="#292524"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M90 47 L92 29 L77 38 Z" fill="#FDA4AF" />

      {/* Chubby Cat Head */}
      <ellipse
        cx="60"
        cy="61"
        rx="37"
        ry="31"
        fill="#FFFBEB"
        stroke="#292524"
        strokeWidth="3.5"
      />

      {/* Cute orange forehead stripes */}
      <path d="M55 31 V39 M60 30 V41 M65 31 V39" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />

      {/* Big Kawaii Glossy Eyes */}
      <circle cx="44" cy="59" r="6.8" fill="#1C1917" />
      <circle cx="41.8" cy="56.5" r="2.5" fill="#FFFFFF" />
      <circle cx="46.2" cy="61.5" r="1.2" fill="#FFFFFF" />

      <circle cx="76" cy="59" r="6.8" fill="#1C1917" />
      <circle cx="73.8" cy="56.5" r="2.5" fill="#FFFFFF" />
      <circle cx="78.2" cy="61.5" r="1.2" fill="#FFFFFF" />

      {/* Rosy Cheeks */}
      <ellipse cx="34" cy="67" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.85" />
      <ellipse cx="86" cy="67" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.85" />

      {/* Tiny Pink Nose & :3 Smile */}
      <polygon points="57,64 63,64 60,68" fill="#FB7185" />
      <path
        d="M52 70 Q56 74 60 69 Q64 74 68 70"
        stroke="#292524"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Cute Whiskers */}
      <path d="M18 59 L28 61 M17 66 L28 66" stroke="#78716C" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M102 59 L92 61 M103 66 L92 66" stroke="#78716C" strokeWidth="2.2" strokeLinecap="round" />

      {/* Tiny Round Bomb Held by Cute Paws */}
      <circle cx="60" cy="94" r="14" fill="#EF4444" stroke="#292524" strokeWidth="3" />
      <path d="M55 88 Q58 85 62 86" stroke="#FCA5A5" strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="44" cy="91" rx="7" ry="5.5" fill="#FFFBEB" stroke="#292524" strokeWidth="2.6" />
      <ellipse cx="76" cy="91" rx="7" ry="5.5" fill="#FFFBEB" stroke="#292524" strokeWidth="2.6" />
    </svg>
  );
};
