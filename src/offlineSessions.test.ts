import { test } from "node:test";
import assert from "node:assert/strict";
import { OFFLINE_PLANS, offlineSession, offlineAdapt } from "./offlineSessions";
import { LINES } from "./library";
import type { EmotionalState, FeedbackType } from "./types";

const approved = new Set(Object.values(LINES).map(l => l.t));
const spoken = (text: string) => text.split(/\s*\[pause [\d.]+s\]\s*/).map(t => t.trim()).filter(Boolean);
const banned = /journey|embrace|serenity|deep within|allow yourself|parasympathetic|physiological|hypnotic|heal|cure|treat/i;

for (const state of Object.keys(OFFLINE_PLANS) as EmotionalState[]) {
  test(`offline session for ${state} uses only approved lines`, () => {
    const s = offlineSession(state);
    assert.ok(s.steps.length >= 5);
    for (const part of [s.stateReflection, s.purpose, s.exitInstructions, ...s.steps]) {
      for (const line of spoken(part)) assert.ok(approved.has(line), `not an approved line: ${line}`);
    }
    assert.doesNotMatch(s.techniqueName, banned);
    assert.match(s.techniqueName, /^[A-Z][a-z ]+$/, "sentence case, plain words");
  });
}

for (const fb of ["distracted", "anxiety_increased", "feeling_better", "freeform"] as FeedbackType[]) {
  test(`offline change for ${fb} keeps the session's feeling and uses approved lines`, () => {
    const cur = offlineSession("Stressed / Overwhelmed");
    const s = offlineAdapt(cur, fb, "I can't sleep");
    assert.equal(s.state, cur.state);
    assert.ok(spoken(s.stateReflection).every(l => approved.has(l)));
    assert.ok(s.steps.every(p => spoken(p).every(l => approved.has(l))));
  });
}

test("offline wording and tips have no health claims", () => {
  const s = offlineSession("Tired / Burnout");
  for (const t of Object.values(s.enhancements!).flat()) assert.doesNotMatch(t, banned);
});

test('the Om practice from the Practise page is built from approved lines, with the chant cue alone in its step', async () => {
  const { omSession, OM_PLAN } = await import('./offlineSessions.ts');
  const { LINES } = await import('./library.ts');
  const s = omSession();
  assert.equal(s.techniqueName, 'Om chanting');
  assert.equal(s.breathPacing.type, 'none');
  assert.equal(s.steps.length, 5);
  assert.deepEqual(OM_PLAN.steps[3], ['u07']);
  assert.match(s.steps[0], /stop at any time/);
  for (const id of [...OM_PLAN.reflection, OM_PLAN.purpose, ...OM_PLAN.steps.flat(), ...OM_PLAN.exit]) assert.ok(LINES[id], id);
});
