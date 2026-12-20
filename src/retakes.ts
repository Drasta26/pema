// Lines recorded again in the same voice and settings, because the first take drifted from Drasta's own sound
// (owner, 20 Dec 2026: the sleep wind-down). Each generated take sounds a little different, and phones keep a
// saved clip for a year, so a new take needs a new clip id: the take number becomes part of the id, on the relay
// and in the app alike. To record a line again, add its exact words here (or raise the number).
const TAKES: Record<string, number> = Object.fromEntries([
  "Lie down and get comfortable in your bed.",
  "The day is done, and nothing more needs doing tonight.",
  "Let your breathing slow down by itself.",
  "With each breath out, sink a little further into the bed.",
  "Let your forehead and your eyes soften.",
  "Let your shoulders, arms and hands go loose.",
  "Let your belly and your back soften.",
  "Let your legs and feet grow heavy and warm.",
  "If thoughts come, let them wait until tomorrow.",
  "There is no need to try to sleep.",
  "Just rest, and keep your breath slow and soft.",
  "Count each breath out, from ten down to one.",
  "If you lose count, begin again at ten.",
  "Stay with your breath.",
  "Just this breath.",
  "Thoughts will come, so let them pass and come back.",
  "Rest in the quiet.",
  "There's no need to open your eyes.",
  "Rest now, and let sleep come in its own time.",
  "Good night.",
].map(t => [t.toLowerCase(), 2]));

export const RETAKE_TEXTS = Object.keys(TAKES);

/** Added to a clip's name when the line has been recorded again; empty for a first take. `text` is lower case, single spaced. */
export function takeMark(text: string): string {
  const n = TAKES[text];
  return n ? `|take${n}` : "";
}
