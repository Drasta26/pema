// Sit together: a group meditation at set times (owner, 28 Dec 2026). Shared by the app and the small server
// behind it (relay/circle.ts). Nobody can type anything: the avatar, the name and every message are chosen from
// the lists below and travel as numbers, so no personal details and no free text ever reach other people.
export const CIRCLE_NAME = "Sit together";
export const OPENS_MIN = 10;   // the waiting room opens this long before the start
export const INTRO_S = 15;     // Drasta's opening words, before the video
export const AFTER_MIN = 5;    // to share how it was, before everything is wiped
export const MAX_SITTERS = 100;

// UK times. The two lengths never overlap
export const TIMES: { minutes: 30 | 60; at: string[] }[] = [
  { minutes: 30, at: ["07:30", "13:00", "21:00"] },
  { minutes: 60, at: ["06:00", "19:00"] },
];
export const VIDEOS: Record<number, string> = { 30: "uh7diEofybI", 60: "RSdBkMhAwMU" };
export const TEST_MINUTES = 2; // a short sit, only where the server allows tests

export const AVATARS = [
  ["🪷", "Lotus"], ["🌙", "Moon"], ["🌊", "Ocean"], ["🌿", "Leaf"], ["🕊️", "Dove"], ["🌄", "Sunrise"],
  ["⭐", "Star"], ["🦋", "Butterfly"], ["🐘", "Elephant"], ["🐢", "Turtle"], ["🌻", "Sunflower"], ["🏔️", "Mountain"],
] as const;
export const WORDS = ["Calm", "Gentle", "Quiet", "Kind", "Bright", "Warm", "Still", "Happy"];
export const nameOf = (word: number, avatar: number) => `${WORDS[word] ?? WORDS[0]} ${(AVATARS[avatar] ?? AVATARS[0])[1]}`;

export const BEFORE = ["Namaste 🙏", "Hello everyone", "Good to sit with you", "My first time here", "Ready to begin", "Have a peaceful sit"];
export const AFTER = ["Thank you 🙏", "Feeling calm", "Feeling lighter", "My mind was busy", "It was hard today", "See you next time"];
/** Messages travel as one number: 0-5 before the sit, 10-15 after it. */
export const messageText = (m: number): string | undefined => (m >= 10 ? AFTER[m - 10] : BEFORE[m]);

const OPENINGS = [
  "Let's explore the inner world for the next",
  "Let's enjoy being within for the next",
  "Let's sit together in stillness for the next",
  "Let's come home to the breath for the next",
];
/** The opening words: everyone in a sit hears the same ones, and they change from sit to sit. */
export const openingFor = (sit: Sit): string =>
  `${OPENINGS[Math.floor(sit.start / 3_600_000) % OPENINGS.length]} ${sit.minutes === 60 ? "hour" : sit.minutes === 30 ? "half an hour" : "few minutes"}.`;

export interface Sit { id: string; minutes: number; start: number }
export type Phase = "early" | "gather" | "opening" | "sit" | "share" | "closed";

export const makeSit = (minutes: number, start: number): Sit => ({ id: `${minutes}-${start / 60_000}`, minutes, start });
export const videoStart = (s: Sit) => s.start + INTRO_S * 1000;
export const sitEnd = (s: Sit) => videoStart(s) + s.minutes * 60_000;
export const closes = (s: Sit) => sitEnd(s) + AFTER_MIN * 60_000;
export function phaseOf(s: Sit, now: number): Phase {
  if (now < s.start - OPENS_MIN * 60_000) return "early";
  if (now < s.start) return "gather";
  if (now < videoStart(s)) return "opening";
  if (now < sitEnd(s)) return "sit";
  return now < closes(s) ? "share" : "closed";
}

// The UK clock at a moment, as if it were UTC: the difference is the offset, summer time included
const london = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
function ukParts(at: number): number[] {
  const p = Object.fromEntries(london.formatToParts(at).map(x => [x.type, Number(x.value)]));
  return [p.year, p.month - 1, p.day, p.hour, p.minute];
}
function ukTime(year: number, month: number, day: number, hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  const guess = Date.UTC(year, month, day, h, m);
  const [Y, M, D, H, Mi] = ukParts(guess);
  return guess - (Date.UTC(Y, M, D, H, Mi) - guess);
}

/** The sit of this length that is on now or comes next. */
export function nextSit(minutes: 30 | 60, now: number): Sit {
  const [y, m, d] = ukParts(now);
  const at = TIMES.find(t => t.minutes === minutes)!.at;
  // Once a sit has ended there is nothing left to join, so the next one is offered
  return [-1, 0, 1, 2].flatMap(day => at.map(t => makeSit(minutes, ukTime(y, m, d + day, t)))).find(s => now < sitEnd(s))!;
}

/** A test sit starts on a whole minute, 30 to 90 seconds away, so two windows land in the same one. */
export const testSit = (now: number): Sit => makeSit(TEST_MINUTES, Math.ceil((now + 30_000) / 60_000) * 60_000);

/** Reads a sit's id and checks that it is a real one, open now. */
export function openSit(id: unknown, now: number, tests = false): Sit | null {
  const m = typeof id === "string" ? id.match(/^(\d{1,2})-(\d{8})$/) : null;
  if (!m) return null;
  const sit = makeSit(Number(m[1]), Number(m[2]) * 60_000);
  if (sit.minutes === TEST_MINUTES ? !tests : !TIMES.some(t => t.minutes === sit.minutes)) return null;
  if (["early", "closed"].includes(phaseOf(sit, now))) return null;
  if (sit.minutes === TEST_MINUTES) return sit;
  const [y, mo, d] = ukParts(sit.start);
  return TIMES.find(t => t.minutes === sit.minutes)!.at.some(t => ukTime(y, mo, d, t) === sit.start) ? sit : null;
}
