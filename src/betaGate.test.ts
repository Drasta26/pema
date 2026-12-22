import test from 'node:test';
import assert from 'node:assert/strict';
import { codeFromHash, codeIsRight, ddmmyy } from './betaGate';

test('the code is the UK date as ddmmyy, also around midnight in summer time', () => {
  assert.equal(ddmmyy(new Date('2026-12-22T19:00:00Z'), 'Europe/London'), '221226');
  assert.equal(ddmmyy(new Date('2026-07-01T23:30:00Z'), 'Europe/London'), '020726');
});

test('only the date of the day opens the app', () => {
  const now = new Date('2026-12-22T12:00:00Z');
  assert.ok(codeIsRight('221226', now));
  for (const wrong of ['', '221225', '122226', '2212', '010126']) assert.ok(!codeIsRight(wrong, now));
});

test('the code passed on by bimuti.com is read only in its exact form', () => {
  assert.equal(codeFromHash('#beta=221226'), '221226');
  for (const other of ['', '#beta=', '#beta=2212267', '#today', '#beta=22a226']) assert.equal(codeFromHash(other), null);
});
