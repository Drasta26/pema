// Phones (iPhone above all) only let a page start sound from inside a tap. A session's voice lines start
// seconds later, after the relay answers and between silences, so each new <audio> element was blocked
// after the first line. PeMA therefore keeps ONE audio element and ONE audio context for the whole visit
// and "unlocks" both during the first tap (Begin, or any session button). Later lines reuse them.

let voiceEl: HTMLAudioElement | null = null;
let filmEl: HTMLVideoElement | null = null;
let filmUnlocked = false;
let ctx: AudioContext | null = null;
let unlocked = false;
let silentUrl: string | null = null;

// A tenth of a second of silence as a tiny WAV file, made on the device (no network, no data: address)
function silence(): string {
  if (silentUrl) return silentUrl;
  const rate = 8000, samples = 800;
  const buf = new ArrayBuffer(44 + samples);
  const v = new DataView(buf);
  const text = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  text(0, 'RIFF'); v.setUint32(4, 36 + samples, true); text(8, 'WAVE'); text(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  text(36, 'data'); v.setUint32(40, samples, true);
  for (let i = 0; i < samples; i++) v.setUint8(44 + i, 128); // 8-bit silence
  silentUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  return silentUrl;
}

/** The one audio element used for Drasta's voice lines. */
export function voiceElement(): HTMLAudioElement {
  if (!voiceEl) {
    voiceEl = new Audio();
    voiceEl.preload = 'auto';
    voiceEl.setAttribute('playsinline', '');
  }
  return voiceEl;
}

/** The one video element for a film that must start by itself after spoken words (Om chanting). */
export function filmElement(): HTMLVideoElement {
  if (!filmEl) {
    filmEl = document.createElement('video');
    filmEl.preload = 'auto';
    filmEl.playsInline = true;
    filmEl.setAttribute('playsinline', '');
  }
  return filmEl;
}

/** The one audio context used for the background hum, or null where the browser has none. */
export function audioContext(): AudioContext | null {
  if (!ctx) {
    try {
      const C = window.AudioContext || (window as any).webkitAudioContext;
      if (C) ctx = new C();
    } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/** Call at the start of a tap handler. Safe to call often: after the first success it only wakes the context. */
export function unlockAudio(): void {
  // iPhone: treat PeMA's sound as playback, so the voice is heard even with the ring switch on silent
  try { const s = (navigator as any).audioSession; if (s && s.type !== 'playback') s.type = 'playback'; } catch { /* not supported */ }
  audioContext();
  // A film started later, without a tap, is allowed only on an element that a tap has already played
  if (!filmUnlocked) {
    try {
      const f = filmElement();
      // Never touch a film that is already loaded
      if (!f.src || f.src === silentUrl) {
        f.src = silence();
        f.play().then(() => { filmUnlocked = true; }).catch(() => {});
      }
    } catch { /* no video on this device */ }
  }
  if (unlocked) return;
  try {
    const el = voiceElement();
    // Never interrupt a line that is already playing
    if (el.src && !el.paused && el.src !== silentUrl) { unlocked = true; return; }
    el.src = silence();
    el.play().then(() => { unlocked = true; }).catch(() => {});
  } catch { /* no audio on this device */ }
}
