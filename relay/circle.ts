// The small server behind "Sit together" (src/circle.ts). It keeps, for one sit at a time, which avatars are
// there and which ready-made messages were tapped, all as numbers, and wipes them when the sit closes. It never
// stores a name, an address (IP), or any typed words: there is nowhere in PeMA to type them.
import { AVATARS, WORDS, BEFORE, AFTER, MAX_SITTERS, openSit, phaseOf, closes, type Sit } from "../src/circle";

/** The few database calls needed, so the same code runs on Cloudflare D1 and in tests. */
export interface Db {
  all(sql: string, ...args: (string | number)[]): Promise<any[]>;
  run(sql: string, ...args: (string | number)[]): Promise<void>;
}
const TABLES = [
  "CREATE TABLE IF NOT EXISTS sitters (n INTEGER PRIMARY KEY AUTOINCREMENT, sit TEXT NOT NULL, ends INTEGER NOT NULL, id TEXT NOT NULL, avatar INTEGER NOT NULL, word INTEGER NOT NULL, seen INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS sitters_sit ON sitters (sit)",
  "CREATE TABLE IF NOT EXISTS says (n INTEGER PRIMARY KEY AUTOINCREMENT, sit TEXT NOT NULL, ends INTEGER NOT NULL, who INTEGER NOT NULL, m INTEGER NOT NULL, at INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS says_sit ON says (sit)",
];
const GONE_MS = 75_000;      // not heard from for this long: no longer shown as sitting
const SAY_EVERY_MS = 3_000;
const SAY_MAX = 20;          // messages from one person in one sit

const whole = (v: unknown, below: number): number | null => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < below ? v as number : null);
export interface Answer { status: number; body: Record<string, unknown> }
const no = (status: number, error: string): Answer => ({ status, body: { error } });

const ready = new WeakMap<Db, Promise<void>>();
const setUp = (db: Db) => {
  if (!ready.has(db)) ready.set(db, (async () => { for (const t of TABLES) await db.run(t); })());
  return ready.get(db)!;
};

/** Wipes every sit that has closed. Runs with each request and on a daily timer. */
export async function wipe(db: Db, now: number): Promise<void> {
  await setUp(db);
  await db.run("DELETE FROM sitters WHERE ends < ?", now);
  await db.run("DELETE FROM says WHERE ends < ?", now);
}

async function view(db: Db, sit: Sit, me: number, now: number): Promise<Answer> {
  const people = await db.all("SELECT n, avatar, word FROM sitters WHERE sit = ? AND seen > ? ORDER BY n", sit.id, now - GONE_MS);
  const said = await db.all("SELECT s.n, s.m, p.avatar, p.word, s.who FROM says s JOIN sitters p ON p.n = s.who WHERE s.sit = ? ORDER BY s.n DESC LIMIT 30", sit.id);
  return { status: 200, body: { now, me, people, said: said.reverse() } };
}

export async function handleCircle(db: Db, what: string, body: any, now: number, tests = false): Promise<Answer> {
  const sit = openSit(body?.sit, now, tests);
  if (!sit) return no(404, "not open");
  await wipe(db, now);

  if (what === "join") {
    const avatar = whole(body.avatar, AVATARS.length), word = whole(body.word, WORDS.length);
    if (avatar === null || word === null) return no(400, "bad request");
    const [{ c }] = await db.all("SELECT COUNT(*) AS c FROM sitters WHERE sit = ? AND seen > ?", sit.id, now - GONE_MS);
    if (c >= MAX_SITTERS) return no(409, "full");
    const id = crypto.randomUUID();
    await db.run("INSERT INTO sitters (sit, ends, id, avatar, word, seen) VALUES (?, ?, ?, ?, ?, ?)", sit.id, closes(sit), id, avatar, word, now);
    const [{ n }] = await db.all("SELECT n FROM sitters WHERE id = ?", id);
    const v = await view(db, sit, n, now);
    return { ...v, body: { ...v.body, id } };
  }

  // Only the person's own app knows this id; others see a plain number
  const [who] = typeof body.id === "string" ? await db.all("SELECT n FROM sitters WHERE id = ? AND sit = ?", body.id, sit.id) : [];
  if (!who) return no(403, "join first");
  if (what === "leave") {
    await db.run("UPDATE sitters SET seen = 0 WHERE n = ?", who.n);
    return { status: 200, body: {} };
  }
  if (what === "say") {
    const phase = phaseOf(sit, now);
    const m = phase === "gather" ? whole(body.m, BEFORE.length) : phase === "share" ? whole(body.m - 10, AFTER.length) : null;
    if (m === null) return no(400, "not now");
    const [last] = await db.all("SELECT COUNT(*) AS c, MAX(at) AS at FROM says WHERE who = ?", who.n);
    if (last.c >= SAY_MAX || (last.at && now - last.at < SAY_EVERY_MS)) return no(429, "slow down");
    await db.run("INSERT INTO says (sit, ends, who, m, at) VALUES (?, ?, ?, ?, ?)", sit.id, closes(sit), who.n, phase === "share" ? m + 10 : m, now);
  } else if (what !== "here") return no(404, "not found");
  await db.run("UPDATE sitters SET seen = ? WHERE n = ?", now, who.n);
  return view(db, sit, who.n, now);
}

// ---- Cloudflare Worker, with a D1 database bound as DB ----
interface Env { DB: any; ALLOWED_ORIGINS?: string; TESTS?: string; RATE_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> } }
const dbs = new WeakMap<object, Db>();
function d1(DB: any): Db {
  if (!dbs.has(DB)) dbs.set(DB, {
    all: async (sql, ...a) => (await DB.prepare(sql).bind(...a).all()).results,
    run: async (sql, ...a) => { await DB.prepare(sql).bind(...a).run(); },
  });
  return dbs.get(DB)!;
}
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = req.headers.get("origin") ?? "";
    const allowed = (env.ALLOWED_ORIGINS ?? "").split(",").map(s => s.trim()).filter(o => o.startsWith("https://")).includes(origin);
    const headers = { "content-type": "application/json", "cache-control": "no-store", vary: "origin", ...(allowed ? { "access-control-allow-origin": origin, "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST" } : {}) };
    const send = (a: Answer) => new Response(JSON.stringify(a.body), { status: a.status, headers });
    if (!allowed) return send(no(403, "forbidden"));
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (req.method !== "POST" || Number(req.headers.get("content-length") ?? 0) > 500) return send(no(400, "bad request"));
    if (env.RATE_LIMITER && !(await env.RATE_LIMITER.limit({ key: req.headers.get("cf-connecting-ip") ?? "" })).success) return send(no(429, "slow down"));
    try {
      return send(await handleCircle(d1(env.DB), new URL(req.url).pathname.slice(1), await req.json(), Date.now(), env.TESTS === "on"));
    } catch {
      return send(no(500, "error"));
    }
  },
  async scheduled(_e: unknown, env: Env): Promise<void> { await wipe(d1(env.DB), Date.now()); },
};
