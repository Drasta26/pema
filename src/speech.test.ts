import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heardText, speechProblem, speechSupported } from './speech.ts';
import { detectCrisis } from './safety.ts';

test('joins what was heard into one tidy line', () => {
  assert.equal(heardText([[{ transcript: ' I feel ' }], [{ transcript: 'really  anxious today' }]]), 'I feel really anxious today');
  assert.equal(heardText([]), '');
});

test('spoken words go through the same crisis check as typed words', () => {
  assert.equal(detectCrisis(heardText([[{ transcript: 'nobody would miss me' }]])), true);
  assert.equal(detectCrisis(heardText([[{ transcript: 'a bit tense after work' }]])), false);
});

test('explains problems in plain words and never blames the person', () => {
  assert.match(speechProblem('not-allowed'), /type instead/);
  assert.match(speechProblem('no-speech'), /try again/);
  assert.equal(speechProblem('aborted'), '');
});

test('is simply unavailable where the browser cannot listen', () => {
  assert.equal(speechSupported(), false);
});
