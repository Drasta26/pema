import test from 'node:test';
import assert from 'node:assert/strict';
import { codeIsRight } from './betaGate';

test('the entry code is Mental Spa, capitals and extra spaces aside', () => {
  for (const right of ['Mental Spa', 'mental spa', 'MENTAL SPA', '  Mental  spa ']) assert.ok(codeIsRight(right), right);
});

test('nothing else opens the app, including the old date code', () => {
  for (const wrong of ['', 'mental', 'spa', 'mentalspa', 'mental spas', '301226']) assert.ok(!codeIsRight(wrong), wrong);
});
