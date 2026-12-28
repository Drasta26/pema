import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { handleCircle, wipe, type Db } from "./circle";
import { makeSit, nextSit, openSit, phaseOf, testSit, sitEnd, closes, openingFor, messageText, BEFORE, AFTER, TIMES } from "../src/circle";
import { detectCrisis } from "../src/safety";

const fresh = (): Db => {
  const s = new DatabaseSync(":memory:");
  return { all: async (q, ...a) => s.prepare(q).all(...a) as any[], run: async (q, ...a) => { s.prepare(q).run(...a); } };
};
const MIN = 60_000;
const sit = nextSit(30, Date.UTC(2026, 11, 29, 12, 0));

test("sit times follow the UK clock, in winter and in summer", () => {
  assert.equal(sit.start, Date.UTC(2026, 11, 29, 13, 0));
  assert.equal(nextSit(30, Date.UTC(2027, 6, 1, 10, 0)).start, Date.UTC(2027, 6, 1, 12, 0), "13:00 in summer is 12:00 UTC");
  assert.equal(nextSit(60, Date.UTC(2026, 11, 29, 21, 0)).start, Date.UTC(2026, 11, 30, 6, 0), "after the last one, tomorrow's first");
  assert.equal(nextSit(30, sit.start + 10 * MIN).id, sit.id, "a sit in progress can still be joined");
});

test("no two sits overlap, waiting room and sharing time included", () => {
  const all = TIMES.flatMap(t => t.at.map(a => { const [h, m] = a.split(":").map(Number); return { from: h * 60 + m - 10, to: h * 60 + m + t.minutes + 6 }; })).sort((a, b) => a.from - b.from);
  for (let i = 1; i < all.length; i++) assert.ok(all[i].from >= all[i - 1].to);
});

test("only real, open sits are accepted; test sits only where allowed", () => {
  assert.equal(openSit(sit.id, sit.start - 11 * MIN), null);
  assert.equal(openSit(sit.id, sit.start - 9 * MIN)?.id, sit.id);
  assert.equal(openSit(sit.id, closes(sit) + 1), null);
  assert.equal(openSit(makeSit(30, sit.start + 5 * MIN).id, sit.start), null, "a made-up time");
  assert.equal(openSit("30-1; DROP TABLE says", sit.start), null);
  const t = testSit(sit.start);
  assert.equal(openSit(t.id, sit.start), null);
  assert.equal(openSit(t.id, sit.start, true)?.id, t.id);
});

test("people see each other's avatars and ready-made messages, never each other's private id", async () => {
  const db = fresh(), at = sit.start - 5 * MIN;
  const a = (await handleCircle(db, "join", { sit: sit.id, avatar: 0, word: 1 }, at)).body as any;
  const b = (await handleCircle(db, "join", { sit: sit.id, avatar: 2, word: 3 }, at + 1)).body as any;
  assert.equal(b.people.length, 2);
  assert.equal((await handleCircle(db, "say", { sit: sit.id, id: a.id, m: 0 }, at + 2)).status, 200);
  const seen = await handleCircle(db, "here", { sit: sit.id, id: b.id }, at + 3);
  assert.deepEqual((seen.body as any).said.map((s: any) => [s.m, s.avatar, s.who]), [[0, 0, a.me]]);
  assert.ok(!JSON.stringify(seen.body).includes(a.id));
  assert.equal((await handleCircle(db, "here", { sit: sit.id, id: "someone" }, at)).status, 403);
});

test("nothing typed can get through, messages wait their turn, and the sit itself is silent", async () => {
  const db = fresh(), at = sit.start - 5 * MIN;
  const a = (await handleCircle(db, "join", { sit: sit.id, avatar: 0, word: 0 }, at)).body as any;
  const say = (m: unknown, when: number) => handleCircle(db, "say", { sit: sit.id, id: a.id, m }, when).then(r => r.status);
  for (const m of ["hello", 6, -1, 1.5, null, 10]) assert.equal(await say(m, at), 400, String(m));
  assert.equal(await say(1, at), 200);
  assert.equal(await say(2, at + 1000), 429);
  assert.equal(await say(1, sit.start + 5 * MIN), 400, "no messages during the sit");
  assert.equal(await say(11, sitEnd(sit) + MIN), 200);
  assert.equal(await say(1, sitEnd(sit) + 2 * MIN), 400, "before-messages stay before");
  assert.equal((await handleCircle(db, "join", { sit: sit.id, avatar: 99, word: 0 }, at)).status, 400);
});

test("people who leave or go quiet disappear, and everything is wiped when the sit closes", async () => {
  const db = fresh(), at = sit.start - 5 * MIN;
  const a = (await handleCircle(db, "join", { sit: sit.id, avatar: 0, word: 0 }, at)).body as any;
  const b = (await handleCircle(db, "join", { sit: sit.id, avatar: 1, word: 0 }, at)).body as any;
  await handleCircle(db, "say", { sit: sit.id, id: b.id, m: 0 }, at);
  await handleCircle(db, "leave", { sit: sit.id, id: b.id }, at + 1);
  assert.equal(((await handleCircle(db, "here", { sit: sit.id, id: a.id }, at + 2)).body as any).people.length, 1);
  const c = (await handleCircle(db, "join", { sit: sit.id, avatar: 1, word: 0 }, at + 2 * MIN)).body as any;
  assert.equal(c.people.length, 1, "a went quiet");
  await wipe(db, closes(sit) + 1);
  for (const t of ["sitters", "says"]) assert.equal((await db.all(`SELECT COUNT(*) AS c FROM ${t}`))[0].c, 0);
});

test("the ready-made words are complete and never trip the crisis check", () => {
  for (const [i, t] of [...BEFORE.entries()]) assert.equal(messageText(i), t);
  for (const [i, t] of [...AFTER.entries()]) assert.equal(messageText(i + 10), t);
  for (const t of [...BEFORE, ...AFTER]) assert.ok(!detectCrisis(t), t);
  assert.match(openingFor(sit), /half an hour\.$/);
  assert.match(openingFor(nextSit(60, sit.start)), /next hour\.$/);
  assert.equal(phaseOf(sit, sit.start + 5000), "opening");
});
