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

/** Check-in: a lotus flower opening. */
export function LotusIcon(p: P) {
  const id = 'ni-lotus';
  return (
    <Frame id={id} {...p}>
      <path d="M2.8 15.2c5.4-.2 9.8 2.4 12.4 7.4-5.8 1.2-10.9-1.4-12.4-7.400z" fill={`url(#${id}-warm)`} opacity="0.7" />
      <path d="M29.2 15.200c-5.4-.2-9.8 2.4-12.4 7.4 5.8 1.2 10.9-1.4 12.4-7.400z" fill={`url(#${id}-warm)`} opacity="0.7" />
      <path d="M8.2 8.600c4.3 2.3 6.7 6.9 7.2 13.8-5.4-1.9-8.3-7-7.2-13.800z" fill={`url(#${id}-warm)`} />
      <path d="M23.8 8.600c-4.3 2.3-6.7 6.9-7.2 13.8 5.4-1.9 8.3-7 7.2-13.800z" fill={`url(#${id}-warm)`} />
      <path d="M16 4.500c4 4.6 4.8 10.6 0 18.2-4.8-7.6-4-13.6 0-18.200z" fill={`url(#${id}-gold)`} />
      <path d="M15 8.500c-1.3 2.6-1.5 5.4-.6 8.4" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.6" />
      <path d="M4.5 25.800c3.6-2 19.4-2 23 0-3.6 3.2-19.4 3.2-23 0z" fill={`url(#${id}-plum)`} />
    </Frame>
  );
}

/** Practise: a person sitting in meditation, hands resting on the knees, in soft light. */
export function SitIcon(p: P) {
  const id = 'ni-sit';
  return (
    <Frame id={id} {...p}>
      <circle cx="16" cy="15" r="13" fill={`url(#${id}-gold)`} opacity="0.4" />
      <circle cx="16" cy="7.8" r="3.5" fill={`url(#${id}-plum)`} />
      <path d="M16 12.400c-3 0-4.9 1.8-5.5 4.700l-2.8 5c-.5 1 .2 2.1 1.3 2.1.6 0 1.1-.3 1.4-.8l2-3.400v3h7.200v-3l2 3.400c.3.5.8.8 1.4.8 1.1 0 1.8-1.1 1.3-2.100l-2.8-5c-.6-2.9-2.5-4.7-5.5-4.700z" fill={`url(#${id}-warm)`} />
      <path d="M4.6 26.700c0-2.3 3.3-3.7 7.3-3.700h8.200c4 0 7.3 1.4 7.3 3.7 0 1.3-1.1 2.3-2.7 2.300H7.300c-1.6 0-2.7-1-2.7-2.300z" fill={`url(#${id}-plum)`} />
      <path d="M13.6 14.800c-.8 1.3-1.1 2.8-1 4.4" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.45" />
    </Frame>
  );
}

/** Journey: balanced stones, one placed on another over time. */
export function StonesIcon(p: P) {
  const id = 'ni-stones';
  return (
    <Frame id={id} {...p}>
      <ellipse cx="16" cy="25.2" rx="11" ry="4.3" fill={`url(#${id}-plum)`} />
      <ellipse cx="16.4" cy="17.7" rx="8" ry="3.7" fill={`url(#${id}-warm)`} />
      <ellipse cx="15.6" cy="11.3" rx="5.3" ry="3" fill={`url(#${id}-gold)`} />
      <ellipse cx="16.2" cy="6.3" rx="2.9" ry="2" fill={`url(#${id}-warm)`} opacity="0.85" />
      <path d="M8 23.800c1.6-1.2 4.2-1.8 7-1.800M10.8 16.500c1.3-.9 3.1-1.3 5.2-1.300M12.2 10.400c.8-.6 1.9-.9 3.2-.9" stroke="#fff" strokeWidth="1" strokeLinecap="round" fill="none" opacity="0.5" />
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

/** Ask: a warm speech bubble with three gold dots, Drasta listening. */
export function AskIcon(p: P) {
  const id = 'ni-ask';
  return (
    <Frame id={id} {...p}>
      <path d="M16 4.500c-6.900 0-12.500 4.500-12.500 10.100 0 3.100 1.700 5.900 4.400 7.700l-1.100 4.600c-.2.800.7 1.400 1.400.900l4.600-3.200c1 .2 2.100.3 3.200.3 6.900 0 12.500-4.500 12.500-10.100S22.900 4.500 16 4.500z" fill={`url(#${id}-warm)`} />
      <circle cx="10.6" cy="14.6" r="1.9" fill={`url(#${id}-gold)`} />
      <circle cx="16" cy="14.6" r="1.9" fill={`url(#${id}-gold)`} />
      <circle cx="21.4" cy="14.6" r="1.9" fill={`url(#${id}-gold)`} />
      <path d="M8 9.200c1.600-1.700 3.900-2.600 6.600-2.800" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.55" />
    </Frame>
  );
}
