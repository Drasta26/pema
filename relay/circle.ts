// The small server behind "Sit together" (src/circle.ts). For one sit at a time it keeps a random id for each
// person, when their app was last heard from and the emoji they chose, and wipes it all once the sit has closed (with the next request, or the 30-minute timer). It
// answers with totals only, and never stores a name, an address (IP) or any words.
import { REACTIONS, MAX_SITTERS, openSit, phaseOf, closes, type Sit } from "../src/circle";

/** The few database calls needed, so the same code runs on Cloudflare D1 and in tests. */
export interface Db {
  all(sql: string, ...args: (string | number)[]): Promise<any[]>;
  run(sql: string, ...args: (string | number)[]): Promise<void>;
}
const TABLES = [
  "CREATE TABLE IF NOT EXISTS sitters (id TEXT PRIMARY KEY, sit TEXT NOT NULL, ends INTEGER NOT NULL, seen INTEGER NOT NULL, r INTEGER)",
  "CREATE INDEX IF NOT EXISTS sitters_sit ON sitters (sit)",
];
const GONE_MS = 75_000;      // not heard from for this long: no longer counted as sitting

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
}

async function view(db: Db, sit: Sit, now: number): Promise<Answer> {
  const [{ c }] = await db.all("SELECT COUNT(*) AS c FROM sitters WHERE sit = ? AND seen > ?", sit.id, now - GONE_MS);
  const rows = await db.all("SELECT r, COUNT(*) AS c FROM sitters WHERE sit = ? AND r IS NOT NULL GROUP BY r", sit.id);
  return { status: 200, body: { now, here: c, felt: REACTIONS.map((_, i) => rows.find(x => x.r === i)?.c ?? 0) } };
}

export async function handleCircle(db: Db, what: string, body: any, now: number, tests = false): Promise<Answer> {
  const sit = openSit(body?.sit, now, tests);
  if (!sit) return no(404, "not open");
  await wipe(db, now);

  if (what === "join") {
    const [{ c }] = await db.all("SELECT COUNT(*) AS c FROM sitters WHERE sit = ? AND seen > ?", sit.id, now - GONE_MS);
    if (c >= MAX_SITTERS) return no(409, "full");
    const id = crypto.randomUUID();
    await db.run("INSERT INTO sitters (id, sit, ends, seen) VALUES (?, ?, ?, ?)", id, sit.id, closes(sit), now);
    const v = await view(db, sit, now);
    return { ...v, body: { ...v.body, id } };
  }

  // Only the person's own app knows this id
  const [who] = typeof body.id === "string" ? await db.all("SELECT id FROM sitters WHERE id = ? AND sit = ?", body.id, sit.id) : [];
  if (!who) return no(403, "join first");
  if (what === "leave") {
    await db.run("UPDATE sitters SET seen = 0 WHERE id = ?", who.id);
    return { status: 200, body: {} };
  }
  if (what === "feel") {
    const r = phaseOf(sit, now) === "share" ? whole(body.r, REACTIONS.length) : null;
    if (r === null) return no(400, "not now");
    await db.run("UPDATE sitters SET r = ? WHERE id = ?", r, who.id); // one each; a new choice replaces the last
  } else if (what !== "here") return no(404, "not found");
  await db.run("UPDATE sitters SET seen = ? WHERE id = ?", now, who.id);
  return view(db, sit, now);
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
    const allowed = (env.ALLOWED_ORIGINS || "https://pema.bimuti.com").split(",").map(s => s.trim()).filter(o => o.startsWith("https://")).includes(origin);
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
