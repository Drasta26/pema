import { test } from "node:test";
import assert from "node:assert/strict";
import { lineClipId, VOICE_ID } from "./voiceClips";
import { lineId } from "../relay/worker";
import { LINES, REMINDER_IDS } from "./library";
import { offlineVoice } from "./offlineSessions";

test("the app finds the same saved clip the relay records", async () => {
  for (const id of [...REMINDER_IDS, "s01", "c04"]) {
    assert.equal(await lineClipId(LINES[id].t), await lineId({ VOICE_ID } as any, LINES[id].t));
  }
});

test("on-device sessions carry Drasta's voice for every line", async () => {
  const v = await offlineVoice("Sad / Low mood");
  assert.ok(v);
  assert.equal(v!.steps.length, 5);
  assert.ok([...v!.intro, ...v!.exit, ...v!.steps.flat()].every(c => /^[0-9a-f]{32}$/.test(c.id!)));
});
