// Sessions built on the device when the relay can't be reached (offline, or the AI is unavailable).
// They use ONLY the approved lines in library.ts, the same words Drasta recorded, so offline sessions follow
// the same wording rules as personalised ones: plain, calm, secular, no health claims.
import { assemble, LINES } from "./library";
import { lineClipId, OM_CHANT_ID } from "./voiceClips";
import { BreathPacing, EmotionalState, FeedbackType, MeditationSession, SessionVoice, VoiceClip } from "./types";

interface Plan { name: string; reflection: string[]; purpose: string; steps: string[][]; exit: string[]; pacing: BreathPacing }

const CLOSE = ["c03", "c05", "c04"];
const gentle: BreathPacing = { inhale: 4, hold1: 0, exhale: 4, hold2: 0, type: "gentle" };

export const OFFLINE_PLANS: Record<EmotionalState, Plan> = {
  // Exhale-focused breathing first: in a randomised trial it lifted mood more than box breathing (Balban 2023)
  "Anxious / Overthinking": { name: "Long breath out and grounding", reflection: ["r03"], purpose: "p13",
    steps: [["s01", "s08", "s03"], ["e01", "e02", "e03"], ["g01", "g02", "g03"], ["g04", "g05", "g06"], ["g08", "b07"]], exit: CLOSE,
    pacing: { inhale: 4, hold1: 0, exhale: 6, hold2: 0, type: "extended" } },
  "Stressed / Overwhelmed": { name: "Body scan and long breath out", reflection: ["r06"], purpose: "p02",
    steps: [["s01", "s08", "s04"], ["e01", "e02", "e03"], ["y01", "y02", "y03"], ["y05", "y08"], ["y09", "b07"]], exit: CLOSE,
    pacing: { inhale: 4, hold1: 0, exhale: 6, hold2: 0, type: "extended" } },
  "Sad / Low mood": { name: "Kindness to yourself", reflection: ["r12"], purpose: "p05",
    steps: [["s01", "s08", "s02"], ["b01", "b02", "b03"], ["l01", "l02", "l03"], ["l04", "l05"], ["l06", "l07"]], exit: ["c05", "c06", "c04"],
    pacing: gentle },
  "Angry / Irritated": { name: "Cooling breath", reflection: ["r11"], purpose: "p06",
    steps: [["s01", "s08", "s04"], ["k01", "k02", "k03"], ["k04", "k05"], ["o02", "o03"], ["b03", "b07"]], exit: CLOSE,
    pacing: { inhale: 4, hold1: 0, exhale: 4, hold2: 0, type: "cooling" } },
  "Restless / Distracted": { name: "Counting breaths", reflection: ["r03"], purpose: "p07",
    steps: [["s01", "s08", "s03"], ["b01", "b02"], ["n01", "n02", "n03"], ["n04", "n05"], ["b06", "b07"]], exit: CLOSE,
    pacing: { inhale: 4, hold1: 0, exhale: 4, hold2: 0, type: "counting" } },
  "Neutral / Balanced": { name: "Simple noticing", reflection: ["r09"], purpose: "p08",
    steps: [["s01", "s08", "s03"], ["b03", "b04"], ["o01", "o02"], ["o04", "o03"], ["o05", "b07"]], exit: CLOSE,
    pacing: { inhale: 5, hold1: 0, exhale: 5, hold2: 0, type: "gentle" } },
  "Tired / Burnout": { name: "Heavy and rested", reflection: ["r02"], purpose: "p03",
    steps: [["s01", "s08", "s06"], ["b01", "b02"], ["t01", "t02", "t03"], ["t04", "t05"], ["t06"]], exit: CLOSE,
    pacing: { inhale: 4, hold1: 0, exhale: 4, hold2: 0, type: "none" } },
  "Emotionally numb / Disconnected": { name: "Reconnecting with the senses", reflection: ["r13"], purpose: "p13",
    steps: [["s01", "s08"], ["m01", "m02"], ["m03", "m04"], ["g07", "m05"], ["g08", "b07"]], exit: CLOSE, pacing: gentle },
  "Happy / Joyful": { name: "Enjoying the good", reflection: ["r08"], purpose: "p09",
    steps: [["s01", "s08", "s03"], ["b01", "b02"], ["j01", "j02"], ["j03", "j04"], ["j05"]], exit: ["c05", "c07", "c04"], pacing: gentle },
  "Euphoric / High-Energy": { name: "Settling your energy", reflection: ["r14"], purpose: "p10",
    steps: [["s01", "s08", "s06"], ["h01", "h02"], ["h03", "h04"], ["b03", "b04"], ["b07"]], exit: CLOSE,
    pacing: { inhale: 4, hold1: 0, exhale: 6, hold2: 0, type: "extended" } },
  "Calm / Content": { name: "Resting in the moment", reflection: ["r07"], purpose: "p11",
    steps: [["s01", "s08", "s03"], ["o01", "o06"], ["o02", "o03"], ["o05"], ["b07"]], exit: ["c05", "c07", "c04"],
    pacing: { inhale: 5, hold1: 0, exhale: 5, hold2: 0, type: "gentle" } },
  "Breath Meditation": { name: "Following the breath", reflection: ["r09"], purpose: "p12",
    steps: [["s01", "s08", "s03"], ["b01", "b02"], ["b03", "b04"], ["b05", "b06"], ["b07"]], exit: CLOSE, pacing: gentle },
  "Breath Scanning Meditation": { name: "Breath and body scan", reflection: ["r09"], purpose: "p12",
    steps: [["s01", "s08", "s03"], ["b03", "b04"], ["y01", "y02", "y03"], ["y05", "y07"], ["y09", "b07"]], exit: CLOSE,
    pacing: { inhale: 5, hold1: 0, exhale: 5, hold2: 0, type: "gentle" } },
};

const ENHANCEMENTS = {
  journalingPrompts: [
    "What is one thing you can feel in your body right now?",
    "What is one thing you can let go of today?",
    "How do you feel after these few minutes?",
  ],
  habitRoutine: [
    "Take three slow breaths before you check your messages.",
    "Keep a glass of water on your desk as a reminder to pause.",
    "Step away from screens for two minutes in the afternoon.",
  ],
  sleepWindDown: [
    "Dim the lights for the last half hour before bed.",
    "Write tomorrow's to-do list so your mind can rest.",
    "Take a few slow breaths once you are in bed.",
  ],
  breathworkProgression: [
    "Try two minutes of box breathing each day this week.",
    "Make your breath out a little longer than your breath in.",
    "Notice three natural breaths when you wake up.",
  ],
};

function build(state: EmotionalState, plan: Plan, reflection = plan.reflection, minutes = 5): MeditationSession {
  const s = assemble({
    detectedState: state, techniqueName: plan.name, reflection, purpose: plan.purpose, steps: plan.steps, exit: plan.exit,
    breathPacing: plan.pacing, enhancements: ENHANCEMENTS,
  }, 16, minutes, Math.min(5, plan.steps.length));
  if (!s) throw new Error(`offline plan for ${state} is not valid`); // guarded by offlineSessions.test.ts
  return {
    id: `sess_local_${Date.now()}`, state, techniqueName: s.techniqueName, stateReflection: s.stateReflection, purpose: s.purpose,
    steps: s.steps, durationText: s.durationText, exitInstructions: s.exitInstructions, breathPacing: plan.pacing, enhancements: ENHANCEMENTS,
  };
}

// Om chanting from the Practise page: always the same approved lines, so it is built here with no AI request.
// Owner (26 Dec): a bit of instruction first, then the actual chanting. The how-to is a few short lines, then
// u07 "Now chant along with me." is followed by the owner's own recorded chant (withOwnChant in claudeService).
export const OM_NAME = "Om chanting";
export const OM_PLAN: Plan = { name: OM_NAME, reflection: ["r09"], purpose: "p14",
  steps: [["s08", "u01"], ["u02", "u05"], ["u07"], ["v13"]], exit: ["c05", "c04"],
  pacing: { inhale: 4, hold1: 0, exhale: 6, hold2: 0, type: "none" } };
export const OM_MINUTES = 5;
const OM_HOW_TO_PAUSE = 1;   // the long practice pauses belong to the chant, not the how-to
export function omSession(): MeditationSession {
  return { ...build("Neutral / Balanced", OM_PLAN, OM_PLAN.reflection, OM_MINUTES), fixed: true };
}
export async function omVoice(): Promise<SessionVoice | undefined> {
  try {
    const brisk = (clips: VoiceClip[]) => clips.map(c => ({ ...c, pause: Math.min(c.pause, OM_HOW_TO_PAUSE) }));
    const steps = await Promise.all(OM_PLAN.steps.map(clipsFor));
    const after = steps.pop()!;
    // The purpose line is on the screen but not spoken, so the chant starts sooner
    return { intro: brisk(await clipsFor(OM_PLAN.reflection)), steps: [...steps.map(brisk), after], exit: await clipsFor(OM_PLAN.exit) };
  } catch {
    return undefined;
  }
}

// Sleep wind-down from the Practise page (owner, 20 Dec): ten minutes for bedtime, lying down, built here with no
// AI request. It never asks the person to open their eyes at the end. Evidence and wording: docs/EVIDENCE.md.
export const SLEEP_NAME = "Sleep wind-down";
export const SLEEP_MINUTES = 10;
export const SLEEP_PLAN: Plan = { name: SLEEP_NAME, reflection: ["r11"], purpose: "p15",
  steps: [["w01", "s08", "w02"], ["e01", "e02", "e03"], ["w03", "w04"], ["w05", "w06"], ["w07", "w08"], ["t04", "t06"], ["w09", "w10"], ["w12", "w13"], ["w11"]],
  exit: ["c08", "c09", "c10"], pacing: { inhale: 4, hold1: 0, exhale: 6, hold2: 0, type: "none" } };
// Twenty minutes at bedtime (from the five-user test: 20 was chosen and 10 was given): the same wind-down with a slow
// body scan and more heavy-and-rested lines added, all already recorded. It still never asks for open eyes.
export const SLEEP_PLAN_LONG: Plan = { ...SLEEP_PLAN,
  steps: [["w01", "s08", "w02"], ["e01", "e02", "e03"], ["w03", "w04"], ["y01", "y02", "y03"], ["y04", "y05", "y06"], ["y07", "y08", "y09"],
    ["w05", "w06"], ["w07", "w08"], ["t01", "t02", "t03"], ["t04", "t06"], ["w09", "w10"], ["w12", "w13"], ["t05"], ["w11"]] };
const sleepPlan = (minutes: number) => (minutes >= 20 ? SLEEP_PLAN_LONG : SLEEP_PLAN);
export function sleepSession(minutes: number = SLEEP_MINUTES): MeditationSession {
  const plan = sleepPlan(minutes);
  return { ...build("Tired / Burnout", plan, plan.reflection, minutes >= 20 ? 20 : SLEEP_MINUTES), fixed: true };
}
export async function sleepVoice(minutes: number = SLEEP_MINUTES): Promise<SessionVoice | undefined> {
  const plan = sleepPlan(minutes);
  try {
    return { intro: await clipsFor([...plan.reflection, plan.purpose]), steps: await Promise.all(plan.steps.map(clipsFor)), exit: await clipsFor(plan.exit) };
  } catch {
    return undefined;
  }
}

// Longer sessions (owner, 20 Dec: 10 and 20 minutes, in Drasta's voice). The personalised five-minute session stays
// as the core; quiet blocks from the same approved library are added before its last step.
// Rebuilt 30 Dec 2026 (they felt like a patchwork): one flow, breath, then body, then open noticing, then stillness.
// Kindness comes in only for low mood, and resting heavy only for tiredness.
export type SessionMinutes = 5 | 10 | 20;
interface Block { ids: string[]; spare?: boolean }
const block = (...ids: string[]): Block => ({ ids });
const spare = (...ids: string[]): Block => ({ ids, spare: true });   // used only when the core already said a block
const BREATH = block("b03", "b04");
const BODY = [block("y01", "y02", "y03"), block("y04", "y05", "y06"), block("y07", "y08", "y09")];

export function extraBlocks(state: string, minutes: 10 | 20): Block[] {
  const own = state === "Sad / Low mood" ? [block("l01", "l02", "l03"), block("l04", "l05")]
    : state === "Tired / Burnout" ? [block("t04", "t05")] : [];
  if (minutes === 10) return [BREATH, spare("b05", "b06"), ...BODY, spare("s06", "s07"), spare("o01", "o03"),
    ...(own.length ? own.slice(0, 1) : [block("o05", "o06")])];
  return [
    BREATH, block("b05", "b06"),
    ...BODY,
    ...own,
    block("o01", "o03"), block("o02", "b07"), spare("o04"), spare("g07", "g08"), spare("s06", "s07"), spare("b01", "b02"), spare("s04", "s05"),
    block("o05", "o06"), ...[block("q01"), block("q02", "q03"), block("q04")].slice(own.length),
  ];
}
const EXTRA_COUNT: Record<SessionMinutes, number> = { 5: 0, 10: 5, 20: 11 };
const withPause = (id: string) => `${LINES[id].t} [pause ${LINES[id].p}s]`;

export async function lengthen(session: MeditationSession, minutes: SessionMinutes): Promise<MeditationSession> {
  if (minutes <= 5 || session.steps.length < 2) return session;
  // Om chanting has its own length; a sleep wind-down asked for at 10 or 20 minutes is the bedtime practice of that length
  if (session.voice?.steps.some(st => st.some(c => c.id === OM_CHANT_ID))) return session;
  if (session.techniqueName === SLEEP_NAME) {
    const voice = await sleepVoice(minutes);
    return { ...sleepSession(minutes), state: session.state, fixed: session.fixed, ...(voice ? { voice } : {}) };
  }
  return { ...(await withBlocks(session, extraBlocks(session.state, minutes as 10 | 20), EXTRA_COUNT[minutes])), durationText: `Duration: ${minutes} minutes` };
}

// Adds up to `count` quiet blocks before the last step, leaving out lines the session already says
async function withBlocks(session: MeditationSession, from: Block[], count: number): Promise<MeditationSession> {
  const said = [session.stateReflection, session.exitInstructions, ...session.steps].join(" ");
  const left = from.map(b => ({ ...b, ids: b.ids.filter(id => !said.includes(LINES[id].t)) })).filter(b => b.ids.length > 0);
  // Spares give way first; after that the flow is shortened by dropping from the middle, keeping the stillness at the end
  while (left.length > Math.max(0, count) && left.some(b => b.spare)) left.splice(left.map(b => !!b.spare).lastIndexOf(true), 1);
  while (left.length > Math.max(0, count)) left.splice(Math.max(0, left.length - 2), 1);
  const blocks = left.map(b => b.ids);
  if (!blocks.length) return session;
  const last = session.steps.length - 1;
  const steps = [...session.steps.slice(0, last), ...blocks.map(b => b.map(withPause).join(" ")), session.steps[last]];
  let voice = session.voice;
  if (voice) {
    try {
      const extra = await Promise.all(blocks.map(clipsFor));
      voice = { ...voice, steps: [...voice.steps.slice(0, last), ...extra, ...voice.steps.slice(last)] };
    } catch { voice = session.voice && { ...session.voice, steps: [...session.voice.steps.slice(0, last), ...blocks.map(() => []), ...session.voice.steps.slice(last)] }; }
  }
  return { ...session, steps, voice };
}

// A change part-way through (22 Dec test: a five-minute set of steps was spread over the rest of a 20-minute clock,
// so one short step lasted minutes). The clock carries on, and the new practice is made to fit the time left:
// quiet blocks are added when there is plenty, and middle steps are left out when there is little.
const STEP_SECONDS = 60;      // an added step is about a minute, as in the 10-minute session
const SHORTEST_STEP = 40;     // enough to say a step's lines and leave some quiet
export async function fitToTime(session: MeditationSession, secondsLeft: number): Promise<MeditationSession> {
  // The chant has its own fixed shape
  if (session.steps.length < 3 || session.voice?.steps.some(st => st.some(c => c.id === OM_CHANT_ID))) return session;
  // The first step (settling in) is skipped after a change, so it takes no time
  const playing = session.steps.length - 1;
  const room = Math.max(1, Math.floor(secondsLeft / SHORTEST_STEP));
  if (room < playing) {
    const keep = <T,>(all: T[]): T[] => [all[0], ...all.slice(1, room), all[all.length - 1]];
    return { ...session, steps: keep(session.steps), voice: session.voice && { ...session.voice, steps: keep(session.voice.steps) } };
  }
  // At bedtime only bedtime lines are added
  const from = session.techniqueName === SLEEP_NAME ? SLEEP_PLAN_LONG.steps.slice(1, -1).map(ids => block(...ids)) : extraBlocks(session.state, 20);
  return withBlocks(session, from, Math.round(secondsLeft / STEP_SECONDS) - playing);
}

export function offlineSession(state: EmotionalState): MeditationSession {
  const plan = OFFLINE_PLANS[state] ?? OFFLINE_PLANS["Neutral / Balanced"];
  return build(OFFLINE_PLANS[state] ? state : "Neutral / Balanced", plan);
}

// Mid-session change on the device: a different approved practice that suits the feedback
export function offlineAdapt(current: MeditationSession, feedback: FeedbackType, text?: string): MeditationSession {
  const target = adaptTarget(feedback, text);
  // "I hear you." opens every change, so the person knows their tap was heard
  const s = build(target, OFFLINE_PLANS[target], ["r01"]);
  // The five-minute core; fitToTime makes it fit the time left on the clock
  return { ...s, state: current.state };
}

// Drasta's recorded voice for an on-device session: the same lines, found by their saved-clip ids.
// Works whenever the relay can serve clips (for example when only the AI is unavailable); fully offline it stays silent.
async function clipsFor(ids: string[]): Promise<VoiceClip[]> {
  return Promise.all(ids.filter(id => LINES[id]).map(async id => ({ id: await lineClipId(LINES[id].t), pause: LINES[id].p })));
}
export async function offlineVoice(state: EmotionalState, reflection?: string[]): Promise<SessionVoice | undefined> {
  const plan = OFFLINE_PLANS[state] ?? OFFLINE_PLANS["Neutral / Balanced"];
  try {
    return {
      intro: await clipsFor([...(reflection ?? plan.reflection), plan.purpose]),
      steps: await Promise.all(plan.steps.map(clipsFor)),
      exit: await clipsFor(plan.exit),
    };
  } catch {
    return undefined; // no secure hashing on this page (e.g. plain http on another device)
  }
}

/** Which practice an on-device change uses for a given piece of feedback. */
export function adaptTarget(feedback: FeedbackType, text?: string): EmotionalState {
  const t = (text || "").toLowerCase();
  return feedback === "distracted" ? "Restless / Distracted"
    : feedback === "anxiety_increased" ? "Anxious / Overthinking"
    : feedback === "feeling_better" ? "Calm / Content"
    : /sleep|tired|bed|exhaust/.test(t) ? "Tired / Burnout"
    : /tense|tension|pain|hurt|ache|stress/.test(t) ? "Stressed / Overwhelmed"
    : "Neutral / Balanced";
}
