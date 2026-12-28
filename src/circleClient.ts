// Talks to the small server behind "Sit together" (relay/circle.ts). Only numbers and a random id are sent.
export interface Seen {
  now: number;
  me: number;
  id?: string;
  people: { n: number; avatar: number; word: number }[];
  said: { n: number; m: number; who: number; avatar: number; word: number }[];
}
const DEV = !!import.meta.env?.DEV;
/** Shown to people only once the owner has said yes and its server is running: VITE_CIRCLE=on in the build. */
export const CIRCLE_ON: boolean = DEV || import.meta.env?.VITE_CIRCLE === "on";
/** Two-minute test sits, on the owner's own computer only. */
export const CIRCLE_TESTS = DEV;
const SERVER = DEV ? "/circle/" : "https://pema-circle.rentuk.workers.dev/";

export async function call(what: "join" | "here" | "say" | "leave", body: Record<string, unknown>, last = false): Promise<Seen> {
  const r = await fetch(SERVER + what, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: last, signal: last ? undefined : AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}
