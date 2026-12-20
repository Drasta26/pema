// Bottom-menu icons: small filled pictures in the Sunrise colours (owner, 20 Dec: more lifelike and relatable
// than line icons). Each has soft shading so it reads as an object sitting on the glass menu.
import React from 'react';

type P = { active: boolean; className?: string };

function Frame({ id, active, className, children }: P & { id: string; children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" style={{ filter: active ? 'none' : 'saturate(0.8) opacity(0.9)' }}>
      <defs>
        <linearGradient id={`${id}-warm`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb547" />
          <stop offset="0.55" stopColor="#ff6b4a" />
          <stop offset="1" stopColor="#e8458b" />
        </linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd98a" />
          <stop offset="1" stopColor="#ffb547" />
        </linearGradient>
        <linearGradient id={`${id}-plum`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a3b86" />
          <stop offset="1" stopColor="#2a1036" />
        </linearGradient>
      </defs>
      {children}
    </svg>
  );
}

/** Check-in: a sun rising over a soft hill. */
export function SunriseIcon(p: P) {
  const id = 'ni-sun';
  return (
    <Frame id={id} {...p}>
      <g stroke={`url(#${id}-gold)`} strokeWidth="2" strokeLinecap="round">
        <path d="M16 3.5v3M6.2 8.2l2.1 2.1M25.8 8.2l-2.1 2.1M2.5 18h3M26.5 18h3" />
      </g>
      <circle cx="16" cy="18" r="7.5" fill={`url(#${id}-warm)`} />
      <ellipse cx="13.4" cy="15" rx="2.6" ry="1.7" fill="#fff" opacity="0.45" />
      <path d="M1.5 29c2.5-6 8-8.5 14.5-8.5S28 23 30.5 29z" fill={`url(#${id}-plum)`} />
      <path d="M5 27.500c3-3.8 7-5 11-5" stroke="#fff" strokeWidth="1" strokeLinecap="round" fill="none" opacity="0.25" />
    </Frame>
  );
}

/** Practise: a person sitting cross-legged, hands on knees. */
export function SitIcon(p: P) {
  const id = 'ni-sit';
  return (
    <Frame id={id} {...p}>
      <circle cx="16" cy="16" r="12.5" fill={`url(#${id}-gold)`} opacity="0.35" />
      <circle cx="16" cy="8" r="3.6" fill={`url(#${id}-plum)`} />
      <path d="M16 12.500c-3.2 0-5 2-5.6 5.200l-1.2 5.300h13.600l-1.2-5.300c-.6-3.2-2.4-5.2-5.6-5.200z" fill={`url(#${id}-warm)`} />
      <path d="M4.5 27c0-2.6 3.2-4.4 7-4.600l4.5 1.6 4.5-1.600c3.8.2 7 2 7 4.6 0 1.3-1.2 2-2.8 2H7.300c-1.6 0-2.8-.7-2.8-2z" fill={`url(#${id}-plum)`} />
      <ellipse cx="14" cy="16.5" rx="1.6" ry="2.6" fill="#fff" opacity="0.3" />
    </Frame>
  );
}

/** Journey: a winding path up to a small flag. */
export function PathIcon(p: P) {
  const id = 'ni-path';
  return (
    <Frame id={id} {...p}>
      <path d="M2 29 12.5 11l5 7.5 3.5-5L30 29z" fill={`url(#${id}-plum)`} />
      <path d="M12.5 11l2.6 3.9-2.3 1.3-2.5-1.400z" fill="#fff" opacity="0.75" />
      <path d="M9 29c5-1.5 9-2.5 7-5.500s2-4 4.5-4.5" stroke={`url(#${id}-gold)`} strokeWidth="2" strokeLinecap="round" fill="none" strokeDasharray="0.1 3.4" />
      <path d="M21 13.500V4" stroke="#2a1036" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M21.6 4.300l7 2.4-7 2.800z" fill={`url(#${id}-warm)`} />
    </Frame>
  );
}

/** More: four soft tiles. */
export function TilesIcon(p: P) {
  const id = 'ni-tiles';
  return (
    <Frame id={id} {...p}>
      <rect x="4" y="4" width="10.5" height="10.5" rx="3.4" fill={`url(#${id}-warm)`} />
      <rect x="17.5" y="4" width="10.5" height="10.5" rx="3.4" fill={`url(#${id}-gold)`} />
      <rect x="4" y="17.5" width="10.5" height="10.5" rx="3.4" fill={`url(#${id}-plum)`} />
      <rect x="17.5" y="17.5" width="10.5" height="10.5" rx="3.4" fill={`url(#${id}-warm)`} opacity="0.75" />
      <path d="M6.5 7.500c.6-1.2 1.6-1.6 3.4-1.600M20 7.500c.6-1.2 1.6-1.6 3.4-1.6" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.6" />
    </Frame>
  );
}
