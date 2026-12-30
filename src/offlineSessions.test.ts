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
  assert.equal(s.steps.length, 4);
  assert.deepEqual(OM_PLAN.steps[2], ['u07']);
  assert.match(s.steps[0], /stop at any time/);
  assert.match(s.steps[1], /say it silently/);
  for (const id of [...OM_PLAN.reflection, OM_PLAN.purpose, ...OM_PLAN.steps.flat(), ...OM_PLAN.exit]) assert.ok(LINES[id], id);
});

test('the sleep wind-down is ten minutes of approved lines and never asks for open eyes at the end', async () => {
  const { sleepSession, SLEEP_PLAN } = await import('./offlineSessions.ts');
  const s = sleepSession();
  assert.equal(s.techniqueName, 'Sleep wind-down');
  assert.equal(s.durationText, 'Duration: 10 minutes');
  assert.equal(s.steps.length, SLEEP_PLAN.steps.length);
  assert.equal(s.steps.length, 9);
  for (const part of [s.stateReflection, s.purpose, s.exitInstructions, ...s.steps]) {
    for (const line of spoken(part)) assert.ok(approved.has(line), `not an approved line: ${line}`);
    assert.doesNotMatch(part, banned);
  }
  assert.ok(s.steps[0].includes(LINES.s08.t), 'step 1 says you can stop at any time');
  assert.doesNotMatch(s.exitInstructions, /open your eyes\.$|When you're ready, open/);
  assert.ok(s.exitInstructions.includes(LINES.c10.t));
  assert.doesNotMatch([s.purpose, ...s.steps, s.exitInstructions].join(' '), /insomnia|fall asleep faster|will sleep|sleep better/i, 'no promise about sleep');
});

test('10- and 20-minute sessions keep the personal session and add quiet blocks before its last step', async () => {
  const { lengthen, offlineSession, OFFLINE_PLANS, extraBlocks } = await import('./offlineSessions.ts');
  for (const state of Object.keys(OFFLINE_PLANS)) for (const m of [10, 20] as const)
    assert.ok(extraBlocks(state, m).every(b => b.ids.every(id => LINES[id])), 'extra blocks name real lines');
  // One flow: breath, then body, then noticing, then stillness. Kindness only for low mood
  const calm = extraBlocks('Calm / Content', 20).filter(b => !b.spare).map(b => b.ids[0]);
  assert.deepEqual(calm, ['b03', 'b05', 'y01', 'y04', 'y07', 'o01', 'o02', 'o05', 'q01', 'q02', 'q04']);
  assert.ok(extraBlocks('Sad / Low mood', 20).some(b => b.ids[0] === 'l01'));
  for (const state of Object.keys(OFFLINE_PLANS) as EmotionalState[]) {
    const five = offlineSession(state);
    assert.equal(await lengthen(five, 5), five);
    for (const [minutes, extra] of [[10, 5], [20, 11]] as const) {
      const s = await lengthen(five, minutes);
      assert.equal(s.durationText, `Duration: ${minutes} minutes`);
      assert.equal(s.steps.length, five.steps.length + extra, `${state} ${minutes}`);
      assert.deepEqual(s.steps.slice(0, five.steps.length - 1), five.steps.slice(0, -1));
      assert.equal(s.steps.at(-1), five.steps.at(-1));
      const lines = s.steps.flatMap(spoken);
      assert.ok(lines.every(l => approved.has(l)));
      assert.equal(new Set(lines).size, lines.length, `${state} ${minutes}: no line is said twice`);
      assert.equal(s.exitInstructions, five.exitInstructions);
    }
  }
});

test('a longer session carries a voice clip list for every added step', async () => {
  const { lengthen, offlineSession, offlineVoice } = await import('./offlineSessions.ts');
  const five = { ...offlineSession('Calm / Content'), voice: await offlineVoice('Calm / Content') };
  const s = await lengthen(five, 20);
  assert.equal(s.voice!.steps.length, s.steps.length);
  s.steps.forEach((text, i) => assert.equal(s.voice!.steps[i].length, spoken(text).length, `step ${i + 1}`));
  assert.ok(s.voice!.steps.flat().every(c => /^[0-9a-f]{32}$/.test(c.id!)));
  assert.deepEqual(s.voice!.exit, five.voice!.exit);
});

test('Om chanting keeps its own length; a sleep wind-down follows the length picker (10 or 20 minutes)', async () => {
  const { lengthen, omSession, sleepSession } = await import('./offlineSessions.ts');
  const { OM_CHANT_ID } = await import('./voiceClips.ts');
  const om = { ...omSession(), voice: { intro: [], steps: [[{ id: OM_CHANT_ID, pause: 0 }]], exit: [] } };
  assert.equal(await lengthen(om, 20), om);
  const aiSleep = { ...sleepSession(), steps: sleepSession().steps.slice(0, 6), durationText: 'Duration: 5 minutes' };
  const ten = await lengthen(aiSleep, 10);
  assert.equal(ten.durationText, 'Duration: 10 minutes');
  assert.equal(ten.steps.length, 9);
  const s = await lengthen(aiSleep, 20);
  assert.equal(s.durationText, 'Duration: 20 minutes');
  assert.equal(s.steps.length, 14);
  for (const part of [s.stateReflection, s.purpose, s.exitInstructions, ...s.steps]) {
    for (const line of spoken(part)) assert.ok(approved.has(line), `not an approved line: ${line}`);
    assert.doesNotMatch(part, banned);
  }
  assert.ok(s.steps[0].includes(LINES.s08.t));
  assert.doesNotMatch([...s.steps, s.exitInstructions].join(' '), /open your eyes\.$|When you're ready, open|insomnia|sleep better/i);
});

test('bedtime words choose the sleep wind-down when the AI cannot be reached; other words do not', async () => {
  const { BEDTIME } = await import('./claudeService.ts');
  for (const t of ["I can't sleep", 'lying awake again', 'going to bed now', 'It is bedtime', 'cannot sleep tonight', 'trouble falling asleep', "can't switch off at night, been awake since 4", 'wide awake in the middle of the night'])
    assert.match(t, BEDTIME, t);
  for (const t of ['I slept well', 'tired after work', 'my bedroom is messy', 'sleepy afternoon', 'stressed about exams'])
    assert.doesNotMatch(t, BEDTIME, t);
});

test('session length: saved choice, read from the session, said in words; journey minutes use it', async () => {
  const { minutesOf, minutesWord, savedMinutes } = await import('./sessionLength.ts');
  const { minutesFor, summarise } = await import('./progress.ts');
  assert.equal(minutesOf('Duration: 20 minutes'), 20);
  assert.equal(minutesOf(undefined), 5);
  assert.equal(minutesOf('Duration: 900 minutes'), 5);
  assert.equal(minutesWord(10), 'ten');
  assert.equal(savedMinutes(), 5, 'five minutes unless chosen otherwise');
  assert.equal(minutesFor('Body scan', 20), 20);
  assert.equal(minutesFor('Body scan'), 5);
  assert.equal(minutesFor('Body scan', -3), 5);
  const now = new Date();
  assert.equal(summarise([{ date: now.toISOString(), technique: 'A', minutes: 20 }, { date: now.toISOString(), technique: 'B' }], now).minutes, 25);
});

test('the Om chant itself starts soon: a few short lines, then the owner\'s recording, and no humming', async () => {
  const { omVoice, omSession } = await import('./offlineSessions.ts');
  const { withOwnChant } = await import('./claudeService.ts');
  const { OM_CHANT_ID } = await import('./voiceClips.ts');
  const voice = (await withOwnChant(await omVoice()))!;
  const all = [...voice.intro, ...voice.steps.flat()];
  const first = all.findIndex(c => c.id === OM_CHANT_ID);
  assert.ok(first > 0 && first <= 6, `the chant comes after ${first} lines`);
  assert.ok(all.slice(0, first).every(c => c.pause <= 1), 'no long silences before the chant');
  assert.equal(all.filter(c => c.id === OM_CHANT_ID).length, 3);
  assert.doesNotMatch(omSession().steps.join(' '), /\bhum/i);
});

test("fixed practices from Practise carry no chosen feeling and are marked fixed", async () => {
  const { omSession, sleepSession } = await import("./offlineSessions");
  for (const s of [omSession(), sleepSession(), sleepSession(20)]) assert.equal(s.fixed, true);
  assert.equal(offlineSession("Anxious / Overthinking").fixed, undefined);
});

test("two reflections that open the same way are not said back to back", async () => {
  const { assemble } = await import("./library");
  const base = { purpose: "p13", steps: OFFLINE_PLANS["Anxious / Overthinking"].steps, exit: ["c03", "c05", "c04"] };
  const twice = assemble({ ...base, reflection: ["r03", "r05"] });
  assert.equal((twice!.stateReflection.match(/It sounds like/g) || []).length, 1);
  const mixed = assemble({ ...base, reflection: ["r03", "r11"] });
  assert.match(mixed!.stateReflection, /It sounds like your mind is busy\..*You can slow down here\./);
});

test("minutes saved are the minutes actually sat", async () => {
  const { minutesSat, minutesPhrase } = await import("./sessionLength");
  assert.equal(minutesSat(5, 5), 1);
  assert.equal(minutesSat(150, 5), 3);
  assert.equal(minutesSat(300, 5), 5);
  assert.equal(minutesSat(1300, 20), 20);
  assert.equal(minutesSat(385, 5), 5);
  assert.equal(minutesPhrase(1), "one minute");
  assert.equal(minutesPhrase(10), "ten minutes");
});

test('a change part-way fits the time left: no step of minutes, and no rush', async () => {
  const { fitToTime, offlineSession, offlineVoice } = await import('./offlineSessions.ts');
  const core = { ...offlineSession('Restless / Distracted'), voice: await offlineVoice('Restless / Distracted') };
  for (const left of [1180, 900, 590, 400, 280, 150, 60, 10]) {
    const s = await fitToTime(core, left);
    const each = left / (s.steps.length - 1); // the settling step is skipped after a change
    assert.ok(each <= 95, `${left}s left: ${each}s a step`);
    if (left >= 40) assert.ok(each >= 40, `${left}s left: ${each}s a step`);
    assert.equal(s.voice?.steps.length, s.steps.length, `${left}: every step keeps its voice`);
    assert.equal(s.steps.at(-1), core.steps.at(-1), 'it still ends on the closing step');
    assert.equal(s.durationText, core.durationText);
  }
});

test('a change to the sleep wind-down adds bedtime lines only', async () => {
  const { fitToTime, sleepSession, SLEEP_PLAN_LONG } = await import('./offlineSessions.ts');
  const { LINES } = await import('./library.ts');
  const short = { ...sleepSession(), steps: sleepSession().steps.slice(0, 5) };
  const s = await fitToTime(short, 1100);
  assert.ok(s.steps.length > 5);
  const bedtime = SLEEP_PLAN_LONG.steps.flat().map(id => LINES[id].t);
  for (const step of s.steps) for (const line of step.split(/\s*\[pause \d+s\]\s*/).filter(Boolean)) assert.ok(bedtime.includes(line), line);
});

test('every spoken breath cue the circle follows says what the circle shows', async () => {
  const { LINES, BREATH_CUES } = await import('./library.ts');
  const says = { inhale: /breathe? in|breath in/i, exhale: /breathe? out|breath out|air leaving/i, hold1: /hold/i, hold2: /pause/i };
  for (const [id, phase] of Object.entries(BREATH_CUES)) assert.match(LINES[id].t, says[phase], id);
});

test('the Om how-to uses only lines already recorded in the guiding voice, and the video is not listed twice', async () => {
  const { OM_HOW_TO, OM_VIDEO, GUIDED_VIDEOS } = await import('./content.ts');
  const { SPA_RECORDINGS } = await import('./spaLines.ts');
  const recorded = new Set([...Object.values(LINES).map((l: any) => (typeof l === 'string' ? l : l.t)), ...SPA_RECORDINGS]);
  for (const l of OM_HOW_TO) assert.ok(recorded.has(l), l);
  assert.ok(!GUIDED_VIDEOS.some(v => v.id === OM_VIDEO.id));
  assert.ok((await import('node:fs')).existsSync(`public${OM_VIDEO.file}`));
});

test('every listed film has its file, so nothing unfinished is shown', async () => {
  const { GUIDED_VIDEOS } = await import('./content.ts');
  const { existsSync } = await import('node:fs');
  for (const v of GUIDED_VIDEOS) if (v.file) assert.ok(existsSync(`public${v.file}`), v.file);
});
