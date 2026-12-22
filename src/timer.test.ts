import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clock, savedTimer, TIMER_LENGTHS } from './timer.ts';
import { worthCounting } from './sessionLength.ts';
import { minutesFor } from './progress.ts';

test('time left reads as minutes, or hours for a full hour', () => {
  assert.equal(clock(3600), '1:00:00');
  assert.equal(clock(3599.2), '1:00:00');
  assert.equal(clock(545), '9:05');
  assert.equal(clock(0.2), '0:01');
  assert.equal(clock(-3), '0:00');
});

test('ten minutes unless chosen before, and Journey counts every length', () => {
  assert.equal(savedTimer(), 10);
  for (const m of TIMER_LENGTHS) assert.equal(minutesFor('Silent timer', m), m);
});

test('under half a minute is not counted', () => {
  assert.equal(worthCounting(29), false);
  assert.equal(worthCounting(30), true);
});
