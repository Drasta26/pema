import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bellDue, clock, savedBell, savedSettle, savedTimer, TIMER_LENGTHS } from './timer.ts';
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

// Walks a sit a quarter of a second at a time, as the page does, and notes when each bell rings (seconds sat)
function bells(total: number, every: number, settle = 0): [string, number][] {
  const rung: [string, number][] = [];
  for (let left = total + settle; left > 0; left -= 0.25) {
    const bell = bellDue(left, left - 0.25, total, every);
    if (bell) rung.push([bell, total - (left - 0.25)]);
  }
  return rung;
}

test('no bells along the way unless chosen', () => {
  assert.equal(savedBell(), 0);
  assert.equal(savedSettle(), 0);
  assert.deepEqual(bells(600, 0), []);
});

test('bells along the way ring on time, and never on the end', () => {
  assert.deepEqual(bells(1200, 300), [['along', 300], ['along', 600], ['along', 900]]);
  assert.deepEqual(bells(900, 600), [['along', 600]]);
});

test('the first bell waits for the settling time, which is not part of the sit', () => {
  assert.deepEqual(bells(300, 120, 30), [['begin', 0], ['along', 120], ['along', 240]]);
});

test('a page that slept through several bells rings once, and only the end bells at the end', () => {
  assert.equal(bellDue(1150, 100, 1200, 60), 'along');
  assert.equal(bellDue(1150, 0, 1200, 60), null);
});
