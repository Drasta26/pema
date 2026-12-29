import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker, { handleCircle, wipe, type Db } from "./circle";
import { makeSit, nextSit, openSit, phaseOf, testSit, sitEnd, closes, openingClip, openingFor, REACTIONS, TIMES } from "../src/circle";

const fresh = (): Db => {
  const s = new DatabaseSync(":memory:");
  return { all: async (q, ...a) => s.prepare(q).all(...a) as any[], run: async (q, ...a) => { s.prepare(q).run(...a); } };
};
const MIN = 60_000;
const sit = nextSit(30, Date.UTC(2026, 11, 29, 12, 0)); // a Tuesday

test("sit times follow the UK clock, in winter and in summer", () => {
  assert.equal(sit.start, Date.UTC(2026, 11, 30, 20, 30), "Wednesday 20:30");
  assert.equal(nextSit(60, Date.UTC(2026, 11, 29, 12, 0)).start, Date.UTC(2027, 0, 4, 5, 30), "Monday 05:30");
  assert.equal(nextSit(30, Date.UTC(2027, 6, 7, 10, 0)).start, Date.UTC(2027, 6, 7, 19, 30), "20:30 in summer is 19:30 UTC");
  assert.equal(nextSit(60, Date.UTC(2027, 6, 4, 23, 30)).start, Date.UTC(2027, 6, 5, 4, 30), "just after midnight in the UK, still Sunday in UTC");
  assert.equal(nextSit(30, sitEnd(sit) + MIN).start, sit.start + 7 * 24 * 60 * MIN, "after this one, next week's");
  assert.notEqual(openingFor(sit), openingFor(nextSit(30, sitEnd(sit) + MIN)), "the words change each week");
  assert.equal(nextSit(30, sit.start + 10 * MIN).id, sit.id, "a sit in progress can still be joined");
});

test("two sits a week, on different days", () => {
  assert.deepEqual(TIMES.map(t => [t.day, t.at, t.minutes]), [[1, "05:30", 60], [3, "20:30", 30]]);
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

test("people get totals only: never each other's id, or who chose what", async () => {
  const db = fresh(), at = sit.start - 5 * MIN, later = sitEnd(sit) + MIN;
  const a = (await handleCircle(db, "join", { sit: sit.id }, at)).body as any;
  const b = (await handleCircle(db, "join", { sit: sit.id }, at + 1)).body as any;
  assert.equal(b.here, 2);
  assert.equal((await handleCircle(db, "feel", { sit: sit.id, id: a.id, r: 1 }, later)).status, 200);
  const seen = (await handleCircle(db, "here", { sit: sit.id, id: b.id }, later + 1)).body as any;
  assert.deepEqual(Object.keys(seen).sort(), ["felt", "here", "now"]);
  assert.deepEqual(seen.felt, [0, 1, 0, 0, 0]);
  assert.ok(!JSON.stringify(seen).includes(a.id));
  assert.equal((await handleCircle(db, "here", { sit: sit.id, id: "someone" }, at)).status, 403);
});

test("only a listed emoji, only after the meditation, one each", async () => {
  const db = fresh(), at = sit.start - 5 * MIN, later = sitEnd(sit) + MIN;
  const a = (await handleCircle(db, "join", { sit: sit.id }, at)).body as any;
  const feel = (r: unknown, when: number) => handleCircle(db, "feel", { sit: sit.id, id: a.id, r }, when);
  assert.equal((await feel(0, at)).status, 400, "not in the waiting time");
  assert.equal((await feel(0, sit.start + 5 * MIN)).status, 400, "not during the sit");
  for (const r of ["hello", REACTIONS.length, -1, 1.5, null]) assert.equal((await feel(r, later)).status, 400, String(r));
  await feel(0, later);
  assert.deepEqual(((await feel(3, later + 1)).body as any).felt, [0, 0, 0, 1, 0], "a new choice replaces the last");
  assert.equal((await handleCircle(db, "say", { sit: sit.id, id: a.id, m: 0 }, later)).status, 404, "there are no messages");
});

test("people who leave or go quiet are not counted, and everything is wiped when the sit closes", async () => {
  const db = fresh(), at = sit.start - 5 * MIN;
  const a = (await handleCircle(db, "join", { sit: sit.id }, at)).body as any;
  const b = (await handleCircle(db, "join", { sit: sit.id }, at)).body as any;
  await handleCircle(db, "leave", { sit: sit.id, id: b.id }, at + 1);
  assert.equal(((await handleCircle(db, "here", { sit: sit.id, id: a.id }, at + 2)).body as any).here, 1);
  assert.equal(((await handleCircle(db, "join", { sit: sit.id }, at + 2 * MIN)).body as any).here, 1, "a went quiet");
  await wipe(db, closes(sit) + 1);
  assert.equal((await db.all("SELECT COUNT(*) AS c FROM sitters"))[0].c, 0);
});

test("the opening words are recorded for every week and length", () => {
  for (let w = 0; w < 4; w++) for (const m of [30, 60]) {
    const s = makeSit(m, sit.start + w * 7 * 24 * 60 * MIN);
    assert.ok(existsSync(`public/audio/${openingClip(s)}.mp3`), openingFor(s));
  }
  assert.match(openingFor(sit), /half an hour\.$/);
  assert.match(openingFor(nextSit(60, sit.start)), /next hour\.$/);
  assert.equal(phaseOf(sit, sit.start + 5000), "opening");
});

test("the Cloudflare side answers PeMA's own address only", async () => {
  const s = new DatabaseSync(":memory:");
  const DB = { prepare: (q: string) => ({ bind: (...a: any[]) => ({ all: async () => ({ results: s.prepare(q).all(...a) }), run: async () => { s.prepare(q).run(...a); } }) }) };
  const ask = (origin: string, method = "POST") => worker.fetch(new Request("https://x.dev/join", { method, headers: { origin }, body: method === "POST" ? JSON.stringify({ sit: testSit(Date.now()).id }) : undefined }), { DB, TESTS: "on" });
  assert.equal((await ask("https://elsewhere.com")).status, 403);
  assert.equal((await ask("https://pema.bimuti.com", "OPTIONS")).status, 204);
  const ok = await ask("https://pema.bimuti.com");
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("access-control-allow-origin"), "https://pema.bimuti.com");
  assert.equal(((await ok.json()) as any).here, 1);
  const real = await worker.fetch(new Request("https://x.dev/join", { method: "POST", headers: { origin: "https://pema.bimuti.com" }, body: JSON.stringify({ sit: testSit(Date.now()).id }) }), { DB });
  assert.equal(real.status, 404, "no test sits on the real server");
});
