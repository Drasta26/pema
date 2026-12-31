// Plays one of Drasta's saved lines. The listener should never have to press anything for the voice:
// 1) Web Audio first. The audio context is woken by the Begin tap and then stays awake, so lines that start
//    seconds or minutes later play by themselves, on phones too. It also lets the voice sit softly in the
//    background (a little quieter, with the sharp top end eased).
// 2) If Web Audio is not available, the one shared <audio> element (also unlocked by the Begin tap).
// Only if both are refused does the session show its "Hear Drasta" button.
import { audioContext, voiceElement } from './audioUnlock';
import { clipBlob, clipUrl, isOwnRecording } from './voiceClips';

export interface PlayingLine {
  /** True when the device refused to start the sound without a tap. */
  blocked: boolean;
  ended: boolean;
  /** How long the line lasts as played (a usual length when the device does not say). */
  seconds: number;
  pause(): void;
  /** Carries on from where it paused; after a refusal, tries again (call from inside a tap). */
  resume(): Promise<void>;
  /** Stops for good; the ended callback is not called. */
  stop(): void;
}

// Owner (20 Dec): pace and softness are right; the voice should be slightly deeper, and quieter, as if guiding
// from the background.
const VOICE_LEVEL = 0.65;       // well under full volume: a companion in the background, not a narrator
export const SPA_LEVEL = 1.1;     // Mental SPA only (owner, 29 Dec 2026: too quiet on a phone). Its loudest line peaks at -0.5 dB here: no higher
const SOFTEN_ABOVE_HZ = 4500;   // ease the crisp top end
const SOFTEN_BY_DB = -2;
const DEEPEN_CENTS = -80;       // under a semitone lower (about 4% slower). Owner, 20 Dec: -140 was too deep; this is the depth they prefer
const DEEPEN_RATE = Math.pow(2, DEEPEN_CENTS / 1200);
const WARM_BELOW_HZ = 220;      // a little more body in the low end
const WARM_BY_DB = 2.5;

const decoded = new Map<string, Promise<AudioBuffer | null>>();
function buffer(ctx: AudioContext, id: string): Promise<AudioBuffer | null> {
  if (!decoded.has(id)) {
    decoded.set(id, clipBlob(id)
      .then(b => (b ? b.arrayBuffer() : null))
      .then(data => (data ? ctx.decodeAudioData(data) : null))
      .catch(() => null));
  }
  return decoded.get(id)!;
}

// The context, if it is awake (or wakes within a moment). Phones keep it awake once a tap has woken it.
async function awakeContext(): Promise<AudioContext | null> {
  const ctx = audioContext();
  if (!ctx) return null;
  if (ctx.state !== 'running') {
    await Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 300))]);
  }
  return ctx.state === 'running' ? ctx : null;
}

let chain: { ctx: AudioContext; input: AudioNode } | null = null;
function voiceChain(ctx: AudioContext): AudioNode {
  if (chain && chain.ctx === ctx) return chain.input;
  const soften = ctx.createBiquadFilter();
  soften.type = 'highshelf';
  soften.frequency.value = SOFTEN_ABOVE_HZ;
  soften.gain.value = SOFTEN_BY_DB;
  const warm = ctx.createBiquadFilter();
  warm.type = 'lowshelf';
  warm.frequency.value = WARM_BELOW_HZ;
  warm.gain.value = WARM_BY_DB;
  const level = ctx.createGain();
  level.gain.value = VOICE_LEVEL;
  soften.connect(warm);
  warm.connect(level);
  level.connect(ctx.destination);
  chain = { ctx, input: soften };
  return soften;
}

// Ask's spoken answers (owner, 20 Dec): natural conversation at normal speed and pitch, at full level,
// with none of the guiding voice's deepening or softening.
let plain: { ctx: AudioContext; input: AudioNode } | null = null;
function plainChain(ctx: AudioContext): AudioNode {
  if (plain && plain.ctx === ctx) return plain.input;
  const level = ctx.createGain();
  level.gain.value = 1;
  level.connect(ctx.destination);
  plain = { ctx, input: level };
  return level;
}

/** Where the first sentence of a recording ends: the middle of the first real pause after the voice has started.
 *  Null when there is no such pause. */
export function firstSentenceEnd(samples: Float32Array, sampleRate: number): number | null {
  const step = Math.round(sampleRate / 100);   // 10 ms
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  const quiet = peak * 0.04;
  let spoken = 0, silent = 0;
  for (let at = 0; at + step <= samples.length; at += step) {
    let loud = false;
    for (let i = at; i < at + step && !loud; i++) loud = Math.abs(samples[i]) > quiet;
    if (loud) {
      if (spoken >= 20 && silent >= 25) return (at - (silent * step) / 2) / sampleRate;
      spoken++; silent = 0;
    } else silent++;
  }
  return null;
}

/** Starts a saved line. Resolves to null when the clip does not exist (the caller moves on).
 *  from: start this many seconds into the recording (to say only its last word).
 *  level: how loud the guiding voice is, when not the usual VOICE_LEVEL.
 *  firstSentence: stop at the first pause, to say only "Well done." from "Well done. You can come back..."
 *  natural: play as recorded (Ask's conversational answers), not as the background guiding voice. */
export async function playLine(id: string, onEnded: () => void, opts: { natural?: boolean; from?: number; level?: number; firstSentence?: boolean } = {}): Promise<PlayingLine | null> {
  let stopped = false;
  const line: PlayingLine = { blocked: false, ended: false, seconds: 3, pause() {}, resume: async () => {}, stop() { stopped = true; } };
  const finish = () => { if (stopped || line.ended) return; line.ended = true; onEnded(); };

  // The owner's own recordings (the Om chant) play exactly as recorded; only the cloned lines are deepened
  const asRecorded = !!opts.natural || isOwnRecording(id);
  const rate = asRecorded ? 1 : DEEPEN_RATE;

  // --- 1) Web Audio ---
  const viaContext = async (): Promise<boolean> => {
    const ctx = await awakeContext();
    const buf = ctx ? await buffer(ctx, id) : null;
    if (!ctx || !buf || stopped) return false;
    // Without a clear pause the line is left unsaid, so the unwanted words are never heard
    const end = opts.firstSentence ? firstSentenceEnd(buf.getChannelData(0), buf.sampleRate) : buf.duration;
    if (end === null) return false;
    let source: AudioBufferSourceNode | null = null;
    let startedAt = 0, offset = opts.from ?? 0;
    const start = () => {
      source = ctx.createBufferSource();
      source.buffer = buf;
      source.playbackRate.value = rate;
      const out = opts.natural ? plainChain(ctx) : voiceChain(ctx);
      if (opts.level && !opts.natural) {
        const lift = ctx.createGain();
        lift.gain.value = opts.level / VOICE_LEVEL;   // the shared chain then applies VOICE_LEVEL
        source.connect(lift);
        lift.connect(out);
      } else source.connect(out);
      source.onended = finish;
      startedAt = ctx.currentTime;
      source.start(0, offset, Math.max(0, end - offset));
    };
    const halt = () => {
      if (!source) return;
      source.onended = null;
      try { source.stop(); } catch { /* already stopped */ }
      source = null;
    };
    line.blocked = false;
    line.seconds = (end - offset) / rate;
    line.pause = () => { if (source) { offset += (ctx.currentTime - startedAt) * rate; halt(); } };
    line.resume = async () => { if (!source && !line.ended && !stopped) { await awakeContext(); start(); } };
    line.stop = () => { stopped = true; halt(); };
    start();
    return true;
  };

  // --- 2) The shared <audio> element ---
  const viaElement = async (): Promise<boolean> => {
    const url = await clipUrl(id);
    if (!url || stopped) return false;
    const a = voiceElement();
    a.onended = finish;
    a.onerror = finish;
    a.src = url;
    if (opts.from) a.currentTime = opts.from;
    // The same slightly deeper, quieter voice as the Web Audio path
    (a as any).preservesPitch = asRecorded;
    a.playbackRate = rate;
    a.volume = opts.natural ? 1 : Math.min(1, opts.level ?? VOICE_LEVEL);
    const play = () => a.play().then(() => { line.blocked = false; }).catch((e: any) => {
      // Only a refusal counts; being interrupted by the next line does not
      if (e?.name === 'NotAllowedError') line.blocked = true;
    });
    line.pause = () => a.pause();
    line.resume = async () => {
      if (line.ended || stopped) return;
      // After a refusal, a tap may have woken Web Audio: prefer it
      if (line.blocked && await viaContext()) { a.onended = null; a.onerror = null; return; }
      await play();
    };
    line.stop = () => { stopped = true; a.onended = null; a.onerror = null; a.pause(); };
    await play();
    return true;
  };

  if (await viaContext()) return line;
  if (!opts.firstSentence && await viaElement()) return line;
  return null;
}
