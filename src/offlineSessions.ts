// Sessions built on the device when the relay can't be reached (offline, or the AI is unavailable).
// They use ONLY the approved lines in library.ts, the same words Drasta recorded, so offline sessions follow
// the same wording rules as personalised ones: plain, calm, secular, no health claims.
import { assemble } from "./library";
import { BreathPacing, EmotionalState, FeedbackType, MeditationSession } from "./types";

interface Plan { name: string; reflection: string[]; purpose: string; steps: string[][]; exit: string[]; pacing: BreathPacing }

const CLOSE = ["c03", "c05", "c04"];
const gentle: BreathPacing = { inhale: 4, hold1: 0, exhale: 4, hold2: 0, type: "gentle" };

export const OFFLINE_PLANS: Record<EmotionalState, Plan> = {
  "Anxious / Overthinking": { name: "Box breathing and grounding", reflection: ["r03"], purpose: "p13",
    steps: [["s01", "s03"], ["x01", "x02", "x03"], ["x04", "x05"], ["g01", "g02", "g03"], ["g04", "g08"], ["b07"]], exit: CLOSE,
    pacing: { inhale: 4, hold1: 4, exhale: 4, hold2: 4, type: "box" } },
  "Stressed / Overwhelmed": { name: "Body scan and long breath out", reflection: ["r06"], purpose: "p02",
    steps: [["s01", "s04", "s05"], ["e01", "e02", "e03"], ["y01", "y02", "y03"], ["y05", "y08"], ["y09", "b07"]], exit: CLOSE,
    pacing: { inhale: 4, hold1: 0, exhale: 6, hold2: 0, type: "extended" } },
  "Sad / Low mood": { name: "Kindness to yourself", reflection: ["r12"], purpose: "p05",
    steps: [["s01", "s02"], ["b01", "b02", "b03"], ["l01", "l02", "l03"], ["l04", "l05"], ["l06", "l07"]], exit: ["c05", "c06", "c04"],
    pacing: gentle },
  "Angry / Irritated": { name: "Cooling breath", reflection: ["r11"], purpose: "p06",
    steps: [["s01", "s04"], ["k01", "k02", "k03"], ["k04", "k05"], ["o02", "o03"], ["b03", "b07"]], exit: CLOSE,
    pacing: { inhale: 4, hold1: 0, exhale: 4, hold2: 0, type: "cooling" } },
  "Restless / Distracted": { name: "Counting breaths", reflection: ["r03"], purpose: "p07",
    steps: [["s01", "s03"], ["b01", "b02"], ["n01", "n02", "n03"], ["n04", "n05"], ["b06", "b07"]], exit: CLOSE,
    pacing: { inhale: 4, hold1: 0, exhale: 4, hold2: 0, type: "counting" } },
  "Neutral / Balanced": { name: "Simple noticing", reflection: ["r09"], purpose: "p08",
    steps: [["s01", "s03"], ["b03", "b04"], ["o01", "o02"], ["o04", "o03"], ["o05", "b07"]], exit: CLOSE,
    pacing: { inhale: 5, hold1: 0, exhale: 5, hold2: 0, type: "gentle" } },
  "Tired / Burnout": { name: "Heavy and rested", reflection: ["r02"], purpose: "p03",
    steps: [["s01", "s06"], ["b01", "b02"], ["t01", "t02", "t03"], ["t04", "t05"], ["t06"]], exit: CLOSE,
    pacing: { inhale: 4, hold1: 0, exhale: 4, hold2: 0, type: "none" } },
  "Emotionally numb / Disconnected": { name: "Reconnecting with the senses", reflection: ["r13"], purpose: "p13",
    steps: [["s01"], ["m01", "m02"], ["m03", "m04"], ["g07", "m05"], ["g08", "b07"]], exit: CLOSE, pacing: gentle },
  "Happy / Joyful": { name: "Enjoying the good", reflection: ["r08"], purpose: "p09",
    steps: [["s01", "s03"], ["b01", "b02"], ["j01", "j02"], ["j03", "j04"], ["j05"]], exit: ["c05", "c07", "c04"], pacing: gentle },
  "Euphoric / High-Energy": { name: "Settling your energy", reflection: ["r14"], purpose: "p10",
    steps: [["s01", "s06"], ["h01", "h02"], ["h03", "h04"], ["b03", "b04"], ["b07"]], exit: CLOSE,
    pacing: { inhale: 4, hold1: 2, exhale: 4, hold2: 2, type: "box" } },
  "Calm / Content": { name: "Resting in the moment", reflection: ["r07"], purpose: "p11",
    steps: [["s01", "s03"], ["o01", "o06"], ["o02", "o03"], ["o05"], ["b07"]], exit: ["c05", "c07", "c04"],
    pacing: { inhale: 5, hold1: 0, exhale: 5, hold2: 0, type: "gentle" } },
  "Breath Meditation": { name: "Following the breath", reflection: ["r09"], purpose: "p12",
    steps: [["s01", "s03"], ["b01", "b02"], ["b03", "b04"], ["b05", "b06"], ["b07"]], exit: CLOSE, pacing: gentle },
  "Breath Scanning Meditation": { name: "Breath and body scan", reflection: ["r09"], purpose: "p12",
    steps: [["s01", "s03"], ["b03", "b04"], ["y01", "y02", "y03"], ["y05", "y07"], ["y09", "b07"]], exit: CLOSE,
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

function build(state: EmotionalState, plan: Plan, reflection = plan.reflection): MeditationSession {
  const s = assemble({
    detectedState: state, techniqueName: plan.name, reflection, purpose: plan.purpose, steps: plan.steps, exit: plan.exit,
    breathPacing: plan.pacing, enhancements: ENHANCEMENTS,
  });
  if (!s) throw new Error(`offline plan for ${state} is not valid`); // guarded by offlineSessions.test.ts
  return {
    id: `sess_local_${Date.now()}`, state, techniqueName: s.techniqueName, stateReflection: s.stateReflection, purpose: s.purpose,
    steps: s.steps, durationText: s.durationText, exitInstructions: s.exitInstructions, breathPacing: plan.pacing, enhancements: ENHANCEMENTS,
  };
}

export function offlineSession(state: EmotionalState): MeditationSession {
  const plan = OFFLINE_PLANS[state] ?? OFFLINE_PLANS["Neutral / Balanced"];
  return build(OFFLINE_PLANS[state] ? state : "Neutral / Balanced", plan);
}

// Mid-session change on the device: a different approved practice that suits the feedback
export function offlineAdapt(current: MeditationSession, feedback: FeedbackType, text?: string): MeditationSession {
  const t = (text || "").toLowerCase();
  const target: EmotionalState =
    feedback === "distracted" ? "Restless / Distracted"
    : feedback === "anxiety_increased" ? "Anxious / Overthinking"
    : feedback === "feeling_better" ? "Calm / Content"
    : /sleep|tired|bed|exhaust/.test(t) ? "Tired / Burnout"
    : /tense|tension|pain|hurt|ache|stress/.test(t) ? "Stressed / Overwhelmed"
    : "Neutral / Balanced";
  // "I hear you." opens every change, so the person knows their tap was heard
  const s = build(target, OFFLINE_PLANS[target], ["r01"]);
  return { ...s, state: current.state, durationText: current.durationText };
}
