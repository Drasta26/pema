import { test } from 'node:test';
import assert from 'node:assert/strict';
import { offlineSession, sleepSession } from './offlineSessions.ts';
import { fromReplay, repeatOf, REPLAYS_KEPT, toReplay, trimReplays } from './replay.ts';

test('a repeated session has the same steps, a new id and no chosen feeling', () => {
  const s = { ...offlineSession('Sad / Low mood'), supportLink: true };
  const again = fromReplay(JSON.parse(JSON.stringify(toReplay(s))));
  assert.deepEqual(again.steps, s.steps);
  assert.equal(again.supportLink, true, 'the helpline link stays above a low-mood session');
  assert.equal(again.fixed, true);
  assert.notEqual(again.id, s.id);
});

test('only entries that can really be repeated offer it', () => {
  assert.equal(repeatOf({ technique: 'Body scan', replay: toReplay(sleepSession()) }), 'session');
  assert.equal(repeatOf({ technique: 'Om chanting' }), 'om');
  assert.equal(repeatOf({ technique: 'Om chanting', replay: toReplay(sleepSession()) }), 'om', 'never an older kept Om session');
  assert.equal(repeatOf({ technique: 'Humming bee breath', replay: toReplay(sleepSession()) }), undefined, 'not offered for now');
  assert.equal(repeatOf({ technique: 'Silent timer' }), 'timer');
  assert.equal(repeatOf({ technique: 'Body scan' }), undefined, 'older personalised entries did not keep their steps');
  assert.equal(repeatOf({ technique: 'constructor' }), undefined);
});

test('only the latest sessions keep their steps, so storage stays small', () => {
  const logs = Array.from({ length: REPLAYS_KEPT + 3 }, (_, i) => ({ id: String(i), replay: toReplay(sleepSession()) }));
  const out = trimReplays(logs);
  assert.equal(out.length, logs.length);
  assert.equal(out.filter(l => l.replay).length, REPLAYS_KEPT);
  assert.ok(out[0].replay);
});
