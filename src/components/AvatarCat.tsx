import React from 'react';

interface AvatarCatProps {
  index: number;
  alive?: boolean;
  size?: number;
}

const PALETTES = [
  { bg: '#F59E0B', ear: '#B45309', fur: '#FEF3C7', eye: '#1C1917' },
  { bg: '#10B981', ear: '#047857', fur: '#ECFDF5', eye: '#064E3B' },
  { bg: '#E11D48', ear: '#9F1239', fur: '#FFF1F2', eye: '#4C0519' },
  { bg: '#0EA5E9', ear: '#0369A1', fur: '#F0F9FF', eye: '#0C4A6E' },
  { bg: '#8B5CF6', ear: '#5B21B6', fur: '#F5F3FF', eye: '#2E1065' },
  { bg: '#EA580C', ear: '#9A3412', fur: '#FFF7ED', eye: '#431407' },
];

export const AvatarCat: React.FC<AvatarCatProps> = ({ index, alive = true, size = 40 }) => {
  const pal = PALETTES[Math.abs(index) % PALETTES.length];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={alive ? 'shrink-0' : 'shrink-0 grayscale opacity-55'}
    >
      <circle cx="24" cy="24" r="22" fill={pal.bg} stroke="#FAF8F4" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M12 20L14 10L21 15H27L34 10L36 20C38 23 38 33 24 35C10 33 10 23 12 20Z" fill={pal.fur} />
      <path d="M14.5 13L19 16L14 19L14.5 13Z" fill={pal.ear} opacity="0.65" />
      <path d="M33.5 13L29 16L34 19L33.5 13Z" fill={pal.ear} opacity="0.65" />
      {alive ? (
        <>
          <circle cx="19" cy="24" r="2.2" fill={pal.eye} />
          <circle cx="29" cy="24" r="2.2" fill={pal.eye} />
          <path d="M22.5 27.5L24 29L25.5 27.5" stroke={pal.ear} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M17 22L21 26M21 22L17 26" stroke={pal.eye} strokeWidth="2" strokeLinecap="round" />
          <path d="M27 22L31 26M31 22L27 26" stroke={pal.eye} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};
