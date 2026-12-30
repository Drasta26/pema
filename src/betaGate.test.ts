import test from 'node:test';
import assert from 'node:assert/strict';
import { codeFromHash, codeIsRight, ddmmyy } from './betaGate';

const now = new Date('2026-12-30T12:00:00Z');

test('Mental Spa opens the app, capitals and extra spaces aside', () => {
  for (const right of ['Mental Spa', 'mental spa', 'MENTAL SPA', '  Mental  spa ']) assert.ok(codeIsRight(right, now), right);
});

test("today's date opens the app too, and nothing else does", () => {
  assert.ok(codeIsRight('301226', now));
  for (const wrong of ['', 'mental', 'spa', 'mentalspa', '291226', '3012']) assert.ok(!codeIsRight(wrong, now), wrong);
});

test('the date is the UK one, also around midnight in summer time', () => {
  assert.equal(ddmmyy(new Date('2026-07-01T23:30:00Z'), 'Europe/London'), '020726');
});

test('the code passed on by bimuti.com is read only in its exact form', () => {
  assert.equal(codeFromHash('#beta=301226'), '301226');
  for (const other of ['', '#beta=', '#beta=3012267', '#today', '#beta=30a226']) assert.equal(codeFromHash(other), null);
});
