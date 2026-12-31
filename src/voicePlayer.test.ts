import test from 'node:test';
import assert from 'node:assert/strict';
import { firstSentenceEnd } from './voicePlayer';

const RATE = 8000;
const sound = (seconds: number, level: number) => Array.from({ length: Math.round(seconds * RATE) }, (_, i) => level * Math.sin(i / 3));
const clip = (...parts: number[][]) => Float32Array.from(parts.flat());

test('the first sentence ends in the middle of the first real pause', () => {
  const end = firstSentenceEnd(clip(sound(0.2, 0), sound(0.7, 0.5), sound(0.6, 0.002), sound(1.5, 0.5)), RATE)!;
  assert.ok(Math.abs(end - 1.2) < 0.05, String(end));
});

test('a short gap between words is not the end, and no pause means none', () => {
  assert.equal(firstSentenceEnd(clip(sound(0.3, 0.5), sound(0.1, 0), sound(1, 0.5)), RATE), null);
});
