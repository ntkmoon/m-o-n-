import React from 'react';

interface AvatarCatProps {
  index: number;
  alive?: boolean;
  size?: number;
}

const PALETTES = [
  { bg: '#FDE68A', ring: '#F59E0B', fur: '#FFFBEB', ear: '#FDA4AF', stripe: '#F59E0B' },
  { bg: '#A7F3D0', ring: '#10B981', fur: '#FFFFFF', ear: '#F9A8D4', stripe: '#34D399' },
  { bg: '#FECDD3', ring: '#F43F5E', fur: '#FFF1F2', ear: '#FB7185', stripe: '#FB7185' },
  { bg: '#BAE6FD', ring: '#0EA5E9', fur: '#F0F9FF', ear: '#F9A8D4', stripe: '#38BDF8' },
  { bg: '#DDD6FE', ring: '#8B5CF6', fur: '#FAF5FF', ear: '#F472B6', stripe: '#A78BFA' },
  { bg: '#FED7AA', ring: '#EA580C', fur: '#FFF7ED', ear: '#FDA4AF', stripe: '#FB923C' },
];

export const AvatarCat: React.FC<AvatarCatProps> = ({ index, alive = true, size = 40 }) => {
  const pal = PALETTES[Math.abs(index) % PALETTES.length];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      className={alive ? 'shrink-0' : 'shrink-0 grayscale opacity-60'}
    >
      <circle cx="28" cy="28" r="25" fill={pal.bg} stroke={pal.ring} strokeWidth="3" />
      {/* Ears */}
      <path d="M13 24 L13 10 L23 17 Z" fill={pal.fur} stroke="#292524" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M43 24 L43 10 L33 17 Z" fill={pal.fur} stroke="#292524" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M15.5 21 L15.5 13.5 L21 17.5 Z" fill={pal.ear} />
      <path d="M40.5 21 L40.5 13.5 L35 17.5 Z" fill={pal.ear} />

      {/* Round Head */}
      <ellipse cx="28" cy="30" rx="17" ry="14" fill={pal.fur} stroke="#292524" strokeWidth="2.2" />
      <path d="M25 16.5 V20 M28 16 V21 M31 16.5 V20" stroke={pal.stripe} strokeWidth="2" strokeLinecap="round" />

      {alive ? (
        <>
          <circle cx="21.5" cy="29" r="3" fill="#1C1917" />
          <circle cx="20.6" cy="28" r="1.1" fill="#FFFFFF" />
          <circle cx="34.5" cy="29" r="3" fill="#1C1917" />
          <circle cx="33.6" cy="28" r="1.1" fill="#FFFFFF" />
          <ellipse cx="16.5" cy="33" rx="2.6" ry="1.5" fill="#FDA4AF" />
          <ellipse cx="39.5" cy="33" rx="2.6" ry="1.5" fill="#FDA4AF" />
          <polygon points="26.5,31.5 29.5,31.5 28,33.5" fill="#FB7185" />
          <path d="M24 34.5 Q26 36.5 28 34.2 Q30 36.5 32 34.5" stroke="#292524" strokeWidth="1.7" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <path d="M19 27 L24 31 M24 27 L19 31" stroke="#1C1917" strokeWidth="2" strokeLinecap="round" />
          <path d="M32 27 L37 31 M37 27 L32 31" stroke="#1C1917" strokeWidth="2" strokeLinecap="round" />
          <path d="M25 35 Q28 33 31 35" stroke="#292524" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </>
      )}
    </svg>
  );
};
