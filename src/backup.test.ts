import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBackup, mergeHistory, MAX_BACKUP_BYTES } from "./backup";

const file = (history: unknown[]) => JSON.stringify({ app: "PeMA", exported: "2026-12-19T10:00:00.000Z", history });

test("reads a PeMA export and keeps only valid entries", () => {
  const out = parseBackup(file([
    { id: "sess_1", date: "2026-12-18T09:00:00.000Z", state: "Sad / Low mood", technique: "Kindness to yourself", rating: "up", notes: "ok" },
    { id: "bad id with spaces", date: "2026-12-18", technique: "x", rating: null, notes: "" },
    { id: "sess_2", date: "not a date", technique: "x", rating: null, notes: "" },
    { id: "sess_3", date: "2026-12-17T09:00:00.000Z", state: "Made up", technique: "Reset", rating: "maybe", notes: 5 },
  ]));
  assert.equal(out?.length, 2);
  assert.equal(out?.[0].state, "Sad / Low mood");
  assert.equal(out?.[1].state, undefined);
  assert.equal(out?.[1].rating, null);
  assert.equal(out?.[1].notes, "");
});

test("refuses files that are not PeMA history", () => {
  assert.equal(parseBackup("not json"), null);
  assert.equal(parseBackup(JSON.stringify({ app: "Other", history: [] })), null);
  assert.equal(parseBackup(JSON.stringify({ app: "PeMA" })), null);
  assert.equal(parseBackup("x".repeat(MAX_BACKUP_BYTES + 1)), null);
});

test("caps long notes", () => {
  const out = parseBackup(file([{ id: "a", date: "2026-12-18T09:00:00.000Z", technique: "t", rating: null, notes: "n".repeat(5000) }]));
  assert.equal(out?.[0].notes.length, 2000);
});

test("merging restores without duplicates, newest first", () => {
  const cur = [{ id: "b", date: "2026-12-19T09:00:00.000Z" }];
  const res = [{ id: "a", date: "2026-12-17T09:00:00.000Z" }, { id: "b", date: "2026-12-19T09:00:00.000Z" }];
  assert.deepEqual(mergeHistory(cur, res).map(e => e.id), ["b", "a"]);
});
