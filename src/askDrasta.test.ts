import { test } from 'node:test';
import assert from 'node:assert/strict';
import { asksLeft, countAsk, checkQuestion, askSystem, ASK_PER_DAY, ASK_REFUSAL } from './askDrasta.ts';
import { detectCrisis } from './safety.ts';

test('device limit: 10 a day, resets the next day', () => {
  let raw: string | null = null;
  for (let i = 0; i < ASK_PER_DAY; i++) raw = countAsk(raw, '2026-12-20');
  assert.equal(asksLeft(raw, '2026-12-20'), 0);
  assert.equal(asksLeft(raw, '2026-12-21'), ASK_PER_DAY);
  assert.equal(asksLeft('not json'), ASK_PER_DAY);
});

test('questions are trimmed and capped', () => {
  assert.equal(checkQuestion({ question: '  How long is the sleep wind-down? ' }), 'How long is the sleep wind-down?');
  assert.equal(checkQuestion({ question: '' }), null);
  assert.equal(checkQuestion({ question: 'x'.repeat(301) }), null);
  assert.equal(checkQuestion('x'), null);
});

test('instructions keep it to PeMA and the articles, no medical advice, risk flag', () => {
  const s = askSystem();
  assert.match(s, /Answer ONLY from the sources/);
  assert.match(s, /medical/);
  assert.match(s, /risk to true/);
  assert.match(s, /<about_pema>/);
});

test('fixed refusal never trips the crisis check', () => {
  assert.equal(detectCrisis(ASK_REFUSAL), false);
});
