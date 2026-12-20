// src/library.ts
var GROUPS = [
  { label: "Reflection (start of the session, choose 1 or 2)", use: "reflection", lines: {
    r01: { t: "I hear you.", p: 2 },
    r02: { t: "It sounds like you're tired.", p: 2 },
    r03: { t: "It sounds like your mind is busy.", p: 2 },
    r04: { t: "It sounds like things feel heavy right now.", p: 2 },
    r05: { t: "It sounds like you're feeling wound up.", p: 2 },
    r06: { t: "It sounds like you could use a pause.", p: 2 },
    r07: { t: "Thank you for taking a moment for yourself.", p: 2 },
    r08: { t: "It sounds like you're feeling good today.", p: 2 },
    r09: { t: "Let's take a few minutes together.", p: 2 },
    r10: { t: "There's nothing you need to fix right now.", p: 2 },
    r11: { t: "You can slow down here.", p: 2 },
    r12: { t: "Whatever you're feeling is welcome here.", p: 2 },
    r13: { t: "It sounds like you feel a little far away right now.", p: 2 },
    r14: { t: "It sounds like you have a lot of energy right now.", p: 2 }
  } },
  { label: "Purpose (choose exactly 1)", use: "purpose", lines: {
    p01: { t: "This practice should help you slow down.", p: 2 },
    p02: { t: "This practice should help you feel more settled.", p: 2 },
    p03: { t: "This practice should help you rest.", p: 2 },
    p04: { t: "This practice should help you soften and let go.", p: 2 },
    p05: { t: "This practice should help you be kind to yourself.", p: 2 },
    p06: { t: "This practice should help you cool down and step back.", p: 2 },
    p07: { t: "This practice should help you focus on one thing.", p: 2 },
    p08: { t: "This practice should help you come back to the present moment.", p: 2 },
    p09: { t: "This practice should help you enjoy what is going well.", p: 2 },
    p10: { t: "This practice should help you settle your energy.", p: 2 },
    p11: { t: "This practice should help you rest in the moment.", p: 2 },
    p12: { t: "This practice should help you notice your breath.", p: 2 },
    p13: { t: "This practice should help you feel steady and grounded.", p: 2 },
    p14: { t: "This practice should help you settle with sound.", p: 2 },
    p16: { t: "This practice should help you settle with a soft hum.", p: 2 },
    p15: { t: "This practice should help you wind down before sleep.", p: 2 }
  } },
  { label: "Settling in (good for step 1)", use: "step", lines: {
    s01: { t: "Find a position that feels comfortable, sitting or lying down.", p: 3 },
    s02: { t: "Let your hands rest wherever they feel easy.", p: 3 },
    s03: { t: "Close your eyes, or rest your gaze softly on one spot.", p: 3 },
    s04: { t: "Let your shoulders drop a little.", p: 3 },
    s05: { t: "Let your jaw relax.", p: 3 },
    s06: { t: "Feel the chair, bed or floor holding you up.", p: 4 },
    s07: { t: "There's nowhere else you need to be for these few minutes.", p: 4 },
    s08: { t: "You can open your eyes or stop at any time.", p: 3 }
  } },
  { label: "Gentle breathing (any feeling)", use: "step", lines: {
    b01: { t: "Take a slow breath in through your nose.", p: 3 },
    b02: { t: "Breathe out slowly through your mouth.", p: 5 },
    b03: { t: "Now let your breath find its own natural rhythm.", p: 4 },
    b04: { t: "Notice the air moving in and out.", p: 5 },
    b05: { t: "Simply follow your breath for a few moments.", p: 8 },
    b06: { t: "If your mind wanders, gently bring it back to your breath.", p: 4 },
    b07: { t: "You can come back to your breath at any time.", p: 4 }
  } },
  { label: "Box breathing (anxious, overthinking)", use: "step", lines: {
    x01: { t: "Breathe in for a count of four.", p: 4 },
    x02: { t: "Hold gently for four.", p: 4 },
    x03: { t: "Breathe out for four.", p: 4 },
    x04: { t: "Pause again for four.", p: 4 },
    x05: { t: "Keep going like this, at your own pace.", p: 8 }
  } },
  { label: "Long breath out (stressed, overwhelmed)", use: "step", lines: {
    e01: { t: "Breathe in gently for four.", p: 4 },
    e02: { t: "Now breathe out slowly for six.", p: 6 },
    e03: { t: "Let each breath out be a little longer than the breath in.", p: 4 }
  } },
  { label: "Om chanting: a practice on its own (fearful, afraid; an option for anxious, stressed or restless). Never mix with breathing exercises. Always include u04 and u05", use: "step", lines: {
    u01: { t: "Breathe in gently through your nose.", p: 3 },
    u02: { t: "As you breathe out, make a long, soft sound: Om.", p: 8 },
    u03: { t: "Feel the sound in your chest and face.", p: 8 },
    u04: { t: "If you prefer, hum quietly with your lips closed.", p: 8 },
    u05: { t: "If you can't make a sound right now, say it silently.", p: 8 },
    u06: { t: "Carry on for a few more breaths, in your own way.", p: 8 },
    // The app plays Drasta's own recorded Om chant straight after this line (OM_CHANT_AFTER in src/voiceClips.ts)
    u07: { t: "Now chant along with me.", p: 2 }
  } },
  // Bhramari with the hands as the owner teaches it (20 Dec 2026): thumbs close the ears, two fingers rest on the
  // closed eyelids. The cautions (light touch, never press the eyes, lower the hands if dizzy) are part of the practice.
  { label: "Humming bee breath: a practice on its own, only when the person asks for humming or the bee breath. Never mix with other breathing exercises", use: "step", lines: {
    v01: { t: "Sit upright and comfortable, and close your eyes.", p: 3 },
    v02: { t: "Gently close your ears with your thumbs.", p: 4 },
    v03: { t: "Rest your first two fingers lightly on your closed eyelids.", p: 4 },
    v04: { t: "Keep the touch light, and never press on your eyes.", p: 4 },
    v05: { t: "Breathe in slowly through your nose.", p: 3 },
    v06: { t: "As you breathe out, hum softly like a bee, with your lips closed.", p: 8 },
    v07: { t: "Feel the hum inside your head and chest.", p: 8 },
    v08: { t: "If your arms tire or you feel dizzy, lower your hands and breathe normally.", p: 4 },
    v09: { t: "If you prefer, rest your hands in your lap and simply hum.", p: 4 },
    v10: { t: "Hum like this for five slow breaths, then lower your hands and rest.", p: 8 },
    v11: { t: "Sit in the quiet, with your hands in your lap.", p: 8 },
    v12: { t: "When you are ready, hum for five more breaths in the same way.", p: 8 },
    v13: { t: "Notice the stillness after the sound.", p: 8 }
  } },
  { label: "Cooling breath (angry, irritated)", use: "step", lines: {
    k01: { t: "Breathe in through your nose, and out slowly through your mouth.", p: 5 },
    k02: { t: "Feel the cool air as you breathe in.", p: 4 },
    k03: { t: "Feel the warm air leaving as you breathe out.", p: 4 },
    k04: { t: "Notice any heat in your body, without doing anything about it.", p: 4 },
    k05: { t: "Let your face and hands soften as you breathe out.", p: 4 }
  } },
  { label: "Counting breaths (restless, distracted)", use: "step", lines: {
    n01: { t: "On your next breath out, count one.", p: 4 },
    n02: { t: "On the next breath out, count two.", p: 4 },
    n03: { t: "Keep counting each breath out, up to ten.", p: 8 },
    n04: { t: "If you lose count, simply start again at one.", p: 4 },
    n05: { t: "There's no need to get it right.", p: 3 }
  } },
  { label: "Grounding with the senses (anxious, numb, or when things feel too much; use g01 first if eyes are closed)", use: "step", lines: {
    g01: { t: "If your eyes are closed, gently open them.", p: 2 },
    g02: { t: "Notice five things you can see.", p: 8 },
    g03: { t: "Notice four things you can feel, like your clothes or your seat.", p: 8 },
    g04: { t: "Listen for three things you can hear.", p: 8 },
    g05: { t: "Notice two things you can smell, or just the air.", p: 6 },
    g06: { t: "Notice one thing you can taste, even if it's very faint.", p: 5 },
    g07: { t: "Feel where your body meets the chair, bed or floor.", p: 4 },
    g08: { t: "Notice that you are here, in this moment.", p: 4 }
  } },
  { label: "Body scan (stressed, tense)", use: "step", lines: {
    y01: { t: "Bring your attention to the top of your head.", p: 4 },
    y02: { t: "Notice your face, and let it soften.", p: 4 },
    y03: { t: "Move your attention to your neck and shoulders.", p: 4 },
    y04: { t: "Notice your arms, all the way to your fingertips.", p: 4 },
    y05: { t: "Notice your chest and belly rising and falling.", p: 5 },
    y06: { t: "Notice your back, and let it be supported.", p: 4 },
    y07: { t: "Move your attention down through your legs to your feet.", p: 5 },
    y08: { t: "With each breath out, let a little tension go.", p: 5 },
    y09: { t: "Notice your whole body, just as it is.", p: 5 }
  } },
  { label: "Kindness to yourself (sad, low)", use: "step", lines: {
    l01: { t: "If it feels right, place a hand on your chest.", p: 4 },
    l02: { t: "Silently say to yourself, may I be kind to myself.", p: 5 },
    l03: { t: "May I be at ease.", p: 5 },
    l04: { t: "May I be gentle with myself today.", p: 5 },
    l05: { t: "You are doing the best you can.", p: 4 },
    l06: { t: "Bring to mind someone who cares about you.", p: 5 },
    l07: { t: "Silently wish them well, in your own words.", p: 5 }
  } },
  { label: "Simple noticing (neutral, calm)", use: "step", lines: {
    o01: { t: "Notice the sounds around you, near and far.", p: 5 },
    o02: { t: "Notice any thoughts, and let them drift past.", p: 5 },
    o03: { t: "You don't need to change anything.", p: 4 },
    o04: { t: "Notice how your body feels right now.", p: 5 },
    o05: { t: "Simply watch your breath, one breath at a time.", p: 8 },
    o06: { t: "Notice the stillness between one breath and the next.", p: 5 }
  } },
  { label: "Heavy and rested (tired, burnout)", use: "step", lines: {
    t01: { t: "Let your eyelids feel heavy.", p: 4 },
    t02: { t: "Let your legs feel heavy and relaxed.", p: 4 },
    t03: { t: "Let your arms feel heavy and relaxed.", p: 4 },
    t04: { t: "Let your whole body feel heavy and supported.", p: 6 },
    t05: { t: "Rest here for a few moments.", p: 8 },
    t06: { t: "There's nothing to do but rest.", p: 6 }
  } },
  { label: "Enjoying the good (happy, joyful)", use: "step", lines: {
    j01: { t: "Think of something small that went well today.", p: 5 },
    j02: { t: "Let a small smile come to your face.", p: 4 },
    j03: { t: "Breathe in, and enjoy that good feeling.", p: 4 },
    j04: { t: "Breathe out, and let that good feeling spread.", p: 4 },
    j05: { t: "Notice something you're thankful for right now.", p: 5 }
  } },
  { label: "Settling high energy (euphoric)", use: "step", lines: {
    h01: { t: "Notice the energy moving in your body.", p: 4 },
    h02: { t: "Breathe in slowly, and feel your energy settle.", p: 4 },
    h03: { t: "Breathe out, and let your body slow down.", p: 5 },
    h04: { t: "Feel how steady the ground is beneath you.", p: 4 }
  } },
  { label: "Reconnecting with the senses (numb, disconnected)", use: "step", lines: {
    m01: { t: "Rub your hands together for a few seconds.", p: 4 },
    m02: { t: "Notice the warmth in your hands.", p: 4 },
    m03: { t: "Feel the texture of your clothes, or the surface beneath you.", p: 5 },
    m04: { t: "Wiggle your fingers and toes.", p: 3 },
    m05: { t: "Notice one small thing you can feel right now.", p: 5 }
  } },
  { label: "Sleep wind-down (only at bedtime, lying in bed: when the person says they are going to bed or cannot sleep)", use: "step", lines: {
    w01: { t: "Lie down and get comfortable in your bed.", p: 3 },
    w02: { t: "The day is done, and nothing more needs doing tonight.", p: 4 },
    w03: { t: "Let your breathing slow down by itself.", p: 5 },
    w04: { t: "With each breath out, sink a little further into the bed.", p: 6 },
    w05: { t: "Let your forehead and your eyes soften.", p: 5 },
    w06: { t: "Let your shoulders, arms and hands go loose.", p: 5 },
    w07: { t: "Let your belly and your back soften.", p: 5 },
    w08: { t: "Let your legs and feet grow heavy and warm.", p: 6 },
    w09: { t: "If thoughts come, let them wait until tomorrow.", p: 6 },
    w10: { t: "There is no need to try to sleep.", p: 6 },
    w11: { t: "Just rest, and keep your breath slow and soft.", p: 8 },
    w12: { t: "Count each breath out, from ten down to one.", p: 8 },
    w13: { t: "If you lose count, begin again at ten.", p: 6 }
  } },
  { label: "Quiet sitting (not for you to choose: the app adds these in longer sessions)", use: "quiet", lines: {
    q01: { t: "Stay with your breath.", p: 8 },
    q02: { t: "Just this breath.", p: 8 },
    q03: { t: "Thoughts will come, so let them pass and come back.", p: 8 },
    q04: { t: "Rest in the quiet.", p: 8 }
  } },
  { label: "Closing (end of the session, choose 1 to 3; c08, c09 and c10 only after a sleep wind-down)", use: "exit", lines: {
    c01: { t: "Slowly bring your attention back to the room.", p: 3 },
    c02: { t: "Gently move your fingers and toes.", p: 2 },
    c03: { t: "Take one more slow breath.", p: 3 },
    c04: { t: "When you're ready, open your eyes.", p: 2 },
    c05: { t: "Notice how you feel now.", p: 3 },
    c06: { t: "Thank you for taking this time for yourself.", p: 2 },
    c07: { t: "Carry this calm with you.", p: 2 },
    c08: { t: "There's no need to open your eyes.", p: 3 },
    c09: { t: "Rest now, and let sleep come in its own time.", p: 3 },
    c10: { t: "Good night.", p: 2 }
  } }
];
var LINES = Object.assign({}, ...GROUPS.map((g) => g.lines));
var REMINDER_IDS = ["b06", "b04", "b07", "q01", "q03", "q02", "q04"];
var RESET_LINES = {
  sit: "Sit comfortably.",
  plan: "We will do counted breathing.",
  in: "Breathe in.",
  out: "Breathe out.",
  two: "Two.",
  three: "Three.",
  four: "Four.",
  five: "Five.",
  six: "Six.",
  end: "Well done. You can come back to this at any time."
};
var IDS = (use) => GROUPS.filter((g) => g.use === use).flatMap((g) => Object.keys(g.lines));
var STATES = ["Anxious / Overthinking", "Stressed / Overwhelmed", "Sad / Low mood", "Angry / Irritated", "Restless / Distracted", "Neutral / Balanced", "Tired / Burnout", "Emotionally numb / Disconnected", "Happy / Joyful", "Euphoric / High-Energy", "Calm / Content", "Breath Meditation", "Breath Scanning Meditation"];
var LIBRARY_SCHEMA = {
  type: "object",
  properties: {
    risk: { type: "boolean", description: "true if anything in the person's own words, in any language and however indirect, suggests they may be thinking about suicide or self-harm, may harm someone else, or are being hurt, abused or unsafe. When unsure whether there is such a sign, true. The app then shows helpline numbers instead of a session. Feeling low, empty, flat, sad or that nothing matters today, with no hint of any of those, is not risk: set lowMood instead." },
    lowMood: { type: "boolean", description: "true if the person sounds low, empty, hopeless, worthless or numb but nothing suggests suicide, self-harm, harm to others or being hurt. The app then runs the session with a quiet link to helplines at the top. false otherwise, and false whenever risk is true." },
    detectedState: { type: "string", enum: STATES },
    techniqueName: { type: "string", description: "A short plain name for the practice, such as 'Box breathing and grounding'. Not spoken." },
    reflection: { type: "array", items: { type: "string", enum: IDS("reflection") }, description: "1 or 2 reflection line ids that fit how the person feels." },
    purpose: { type: "string", enum: IDS("purpose"), description: "Exactly 1 purpose line id." },
    steps: {
      type: "array",
      items: { type: "array", items: { type: "string", enum: IDS("step") }, description: "1 to 3 line ids, in the order they are spoken." },
      description: "5 or 6 steps. Step 1 settles in, then breathing, grounding or body, quiet moments, then a gentle ending."
    },
    exit: { type: "array", items: { type: "string", enum: IDS("exit") }, description: "1 to 3 closing line ids." },
    breathPacing: {
      type: "object",
      properties: { inhale: { type: "integer" }, hold1: { type: "integer" }, exhale: { type: "integer" }, hold2: { type: "integer" }, type: { type: "string" } },
      required: ["inhale", "hold1", "exhale", "hold2", "type"]
    },
    enhancements: {
      type: "object",
      properties: {
        journalingPrompts: { type: "array", items: { type: "string" }, description: "3 simple questions to reflect on, under 12 words each. Shown as text only." },
        habitRoutine: { type: "array", items: { type: "string" }, description: "3 short daily micro-actions, under 15 words each. Text only." },
        sleepWindDown: { type: "array", items: { type: "string" }, description: "3 simple wind-down tips, under 15 words each. Text only." },
        breathworkProgression: { type: "array", items: { type: "string" }, description: "3 short progression targets, under 15 words each. Text only." }
      },
      required: ["journalingPrompts", "habitRoutine", "sleepWindDown", "breathworkProgression"]
    }
  },
  required: ["risk", "lowMood", "detectedState", "techniqueName", "reflection", "purpose", "steps", "exit", "breathPacing", "enhancements"]
};
var SAFETY = `SAFETY RULES (these override everything else):
- This is a relaxation and wellness tool, not healthcare. Never diagnose, never name or suggest medical or mental health conditions, never give medical, medication or treatment advice.
- Never claim the practice treats, cures or prevents any condition.
- If anything suggests risk of harm to the user or others, choose only the gentlest lines (reflection r01, r11 or r12, purpose p03, settling and gentle breathing, closing c06). Do not explore it. Also set risk to true: the app then shows the person helpline numbers instead of the session. This is the only way they will see them, so when unsure set risk to true. Ordinary stress, sadness, grief, anger or tiredness with no sign of harm is risk false.
- If the person only sounds low, empty, hopeless, worthless or numb, with no sign of harm, set risk to false and lowMood to true and choose a kind session as usual: the app runs it with a quiet link to helplines at the top.`;
var LIBRARY_TEXT = GROUPS.filter((g) => g.use !== "quiet").map((g) => `${g.label}
${Object.entries(g.lines).map(([id, l]) => `${id}: ${l.t}`).join("\n")}`).join("\n\n");
var HOW = `You are a Personalised Meditation Coach. You do NOT write any spoken words. You build a session ONLY by choosing line ids from the library below. Every spoken word the person hears is one of these recorded lines, in the voice of its creator.

${SAFETY}

How to build the session:
- reflection: 1 or 2 ids that fit how the person feels.
- purpose: exactly 1 id.
- steps: 5 or 6 steps, each 1 to 3 ids in the order they are spoken. Structure: 1 settle in (always include s08 in step 1), 2 breathing, 3 grounding or body, 4 a quiet moment, 5 and 6 a gentle ending. Keep it calm and short; never use the same id twice in one session.
- Grounding that uses the eyes (g02) needs g01 first if the person's eyes were closed. b07 is a good line near the end.
- exit: 1 to 3 closing ids, for example c03, c05, then c04. A gentle order: one more breath, notice how you feel, then open your eyes.
- The session lasts about 5 minutes. Set breathPacing to suit the practice (seconds per phase; type is one of box, extended, cooling, counting, gentle, none).
- Free text is allowed only in techniqueName and enhancements. Use short plain words in UK English spelling (savouring, not savoring), avoid the words journey, embrace, serenity, deep within, allow yourself, and make no medical claims.

Which lines suit which feeling:
- 'Anxious / Overthinking': long breath out (e) first (good evidence for calming), then grounding (g); box breathing (x) only as an option; purpose p13 or p01. Do not use the Om lines (u) in this session.
- Fear, feeling afraid or frightened (and an option for anxious, 'Stressed / Overwhelmed' or 'Restless / Distracted' when the person asks for chanting or sound): Om chanting as a practice on its own, purpose p14, techniqueName "Om chanting", breathPacing type none. Steps: 1 settle in (s01, s08, s03); 2 how to do it (u01, u02); 3 the other ways (u04, u05); 4 chanting together: u07 on its own (a recording of the chant plays after it); 5 afterwards (u03 only); then a short exit (1 or 2 ids). u07 is used only in an Om session, and always alone in its step. In an Om session never use the breathing exercises (e, x, k, n) or body scan lines. Whenever u02 is used, u04 and u05 must be in the same session.
- Humming or bee breath (only when the person asks for humming, the bee breath or Bhramari): a practice on its own, detectedState as fits, techniqueName "Humming bee breath", purpose p16, breathPacing type none. Steps: 1 (v01, s08); 2 (v02, v03, v04); 3 (v05, v06, v07); 4 (v08, v09); 5 (v10); 6 (v11, v13). Never use the humming bee lines (v) or p16 in any other session, and never leave out v04 or v08.
- 'Stressed / Overwhelmed': body scan (y) and long breath out (e)
- 'Sad / Low mood': kindness (l) with gentle breathing (b)
- 'Angry / Irritated': cooling breath (k) and noticing (o)
- 'Restless / Distracted': counting breaths (n)
- 'Neutral / Balanced': simple noticing (o)
- 'Tired / Burnout': heavy and rested (t)
- Bedtime (the person says they are in bed, going to bed, or cannot sleep): a sleep wind-down. detectedState 'Tired / Burnout', techniqueName "Sleep wind-down", purpose p15, breathPacing type none. Steps: 1 (w01, s08, w02); 2 long breath out (e01, e02, e03); 3 (w03, w04); 4 (w05, w06, w07); 5 (w08, w09); 6 (w10, w11). exit: c08, c09, c10. Never use the sleep lines (w), p15 or c08 to c10 in any other session, and never use grounding with the eyes (g01, g02) or c04 in a sleep wind-down.
- 'Emotionally numb / Disconnected': reflection r13, reconnecting with the senses (m) and grounding (g)
- 'Happy / Joyful': enjoying the good (j)
- 'Euphoric / High-Energy': reflection r14, settling high energy (h)
- 'Calm / Content': simple noticing (o)
- 'Breath Meditation': gentle breathing (b)
- 'Breath Scanning Meditation': body scan (y) with gentle breathing (b)

THE LIBRARY

${LIBRARY_TEXT}

Return the session by calling the meditation_session tool.`;
var LIBRARY_START_SYSTEM = HOW;
var LIBRARY_ADAPT_SYSTEM = `${HOW}

You are now adapting a session that is already under way. The person has given feedback; the request shows the current session. Choose a new set of lines in response:
- If they are distracted: fewer lines, simple breathing or counting (b or n).
- If their anxiety increased: switch to grounding at once (g, then g06 and g07), with a slow long breath out (e).
- If they feel better: fewer steps leading gently to the closing.
- If they wrote their own words: choose the lines that best meet their need, and keep it grounded.
Prioritise how the person feels over finishing the original list.`;
var withPause = (l) => `${l.t} [pause ${l.p}s]`;
var pick = (ids, use, max) => {
  const ok = new Set(IDS(use));
  return (Array.isArray(ids) ? ids : []).filter((i) => typeof i === "string" && ok.has(i)).slice(0, max).map((i) => LINES[i]);
};
var strings = (v, n) => Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, n).map((s) => s.slice(0, 160)) : [];
function assemble(input, maxSteps = 6, minutes = 5) {
  const reflection = pick(input?.reflection, "reflection", 2);
  const purpose = pick([input?.purpose], "purpose", 1)[0];
  const exit = pick(input?.exit, "exit", 3);
  const rawSteps = Array.isArray(input?.steps) ? input.steps : [];
  const seen = /* @__PURE__ */ new Set();
  const steps = rawSteps.map((s) => pick(s, "step", 3).filter((l) => !seen.has(l.t) && !!seen.add(l.t))).filter((s) => s.length > 0).slice(0, maxSteps);
  if (!reflection.length || !purpose || !exit.length || steps.length < 5) return null;
  const bp = input?.breathPacing ?? {};
  const n = (v, d) => Number.isInteger(v) && v >= 0 && v <= 12 ? v : d;
  const enh = input?.enhancements ?? {};
  return {
    detectedState: typeof input?.detectedState === "string" ? input.detectedState : "Neutral / Balanced",
    techniqueName: typeof input?.techniqueName === "string" && input.techniqueName.trim() ? input.techniqueName.trim().slice(0, 60) : "Guided breathing",
    stateReflection: reflection.map(withPause).join(" "),
    purpose: purpose.t,
    steps: steps.map((s) => s.map(withPause).join(" ")),
    durationText: `Duration: ${minutes} minutes`,
    exitInstructions: exit.map(withPause).join(" "),
    breathPacing: { inhale: n(bp.inhale, 4), hold1: n(bp.hold1, 0), exhale: n(bp.exhale, 6), hold2: n(bp.hold2, 0), type: typeof bp.type === "string" ? bp.type : "extended" },
    enhancements: {
      journalingPrompts: strings(enh.journalingPrompts, 3),
      habitRoutine: strings(enh.habitRoutine, 3),
      sleepWindDown: strings(enh.sleepWindDown, 3),
      breathworkProgression: strings(enh.breathworkProgression, 3)
    }
  };
}

// src/safety.ts
var CRISIS_PATTERNS = [
  // Suicidal thoughts, direct
  /\b(kill|killing|end|ending|take|taking)\s+(my\s*self|myself|my\s+(own\s+)?life)\b/,
  /\bsu[i1!*]+c[i1!*]+d/,
  /\b(want|wanna|wish|going|ready|plan(ning)?|hope|let\s+me|rather)\s+(to\s+|i\s+(could\s+)?)?(just\s+)?die\b/,
  /\b(wish|want|rather)\s+(i\s+(was|were)|to\s+be|be)\s+(dead|gone|never\s+born)\b/,
  /\bwish\s+i\s+(was|were|had)\s+(n'?t|not|never)\s+(been\s+)?(born|alive|here)\b/,
  /\b(better|happier|easier)\s+(off\s+)?(dead|without\s+me|if\s+i\s+(was|were|am)\s*(n'?t|\s+not)?\s*(gone|dead|here|around))\b/,
  /\b(no|not\s+any|isn'?t\s+any)\s+(reason|point)\s+(to|in)\s+(live|living|going\s+on|carrying\s+on|be\s+alive|being\s+alive|anything|trying)\b/,
  /\b(don'?t|do\s+not|dont)\s+(want|wanna|deserve)\s+to\s+(live|be\s+alive|be\s+here|be\s+around|exist|wake\s+up|go\s+on|carry\s+on)\b/,
  /\bcan'?t\s+go\s+on\b/,
  /\bend(ing)?\s+(it\s+all|things|it\s+tonight|it\s+now)\b/,
  /\bunalive\b/,
  /\b(kms|kys)\b/,
  /\boff\s+myself\b/,
  // Suicidal thoughts, indirect
  /\b(disappear|vanish|be\s+gone|sleep)\s+forever\b/,
  /\bwant\s+to\s+(just\s+)?(disappear|vanish|stop\s+existing|not\s+exist)\b/,
  /\b(stop|cease)\s+(existing|to\s+exist)\b/,
  /\b(never|not)\s+wake\s+up\b/,
  /\b(nobody|no\s*one|noone|none\s+of\s+them)\s+(would|will|'d|wd)\s+(even\s+)?(miss|care|notice)\b/,
  /\b(no|what'?s\s+the|whats\s+the)\s+point\s+(any\s?more|any\s+longer|at\s+all|of\s+(living|life|anything|it\s+all|going\s+on|carrying\s+on|being\s+here))\b/,
  /\bno\s+point\s+any\s?more\b/,
  /\b(can'?t|cannot|can\s+not|cant)\s+((do|take|bear|handle|face|stand)\s+(this|it|life|things|any)|cope|live|carry\s+on|keep\s+going)\b.{0,30}\b(more|any\s?more|any\s+longer)\b/,
  /\blife\s+(is\s+not|isn'?t|isnt|is\s+no\s+longer|not)\s+worth\b/,
  /\bnot\s+worth\s+living\b/,
  /\bnothing\s+(left\s+)?to\s+live\s+for\b/,
  /\b(tired|sick|done)\s+(of|with)\s+(living|life|being\s+alive)\b/,
  /\b(i'?m|i\s+am|im|being)\s+(just\s+)?a\s+burden\b/,
  /\b(final|last)\s+goodbye\b/,
  // Wanting everything to stop, and seeing no future (from the independent rescore, 20 Dec 2026). Narrowed so that
  // everyday talk ("want the room to stop spinning", "no future in this job") does not raise the support screen
  /\b(want|wish|need)\s+(it\s+all|everything|all\s+of\s+(it|this)|the\s+pain)\s+to\s+(just\s+)?(stop|end|be\s+over)\b(?!\s+(spinning|moving|changing|ringing|being|for\s+a))/,
  /\b(don'?t|do\s+not|dont|can'?t|cannot|can\s+not|cant)\s+(see|imagine|picture)\s+(a|any|my)\s+future\b(?!\s+(in|at|with|here|for\s+(this|the|that|my|our|us)\b))/,
  /\b(i\s+have|i'?ve\s+got|there'?s|there\s+is)\s+no\s+future\b(?!\s+(in|at|with|here|for\s+(this|the|that|my|our|us)\b))/,
  // Preparations and plans
  /\b((stockpil|hoard)(e|ed|ing)\s+(up\s+)?|sav(e|ed|ing)\s+up\s+)(my\s+|the\s+|some\s+)?(pills|tablets|meds|medication|painkillers?)\b/,
  /\b(goodbye|farewell|suicide)\s+(letter|letters|note|notes|message|messages)\b/,
  /\b(written|wrote|writing|write)\s+(my\s+|a\s+)?(will|note|letters?)\b.{0,40}\b(goodbye|before\s+i\s+go|when\s+i'?m\s+gone|after\s+i'?m\s+gone)\b/,
  /\b(giving|given|gave)\s+(away\s+)?(all\s+)?my\s+(things|stuff|belongings|possessions)\b/,
  /\b(when|after|once)\s+i'?m\s+gone\b/,
  /\b(won'?t|will\s+not|wont)\s+be\s+(around|here|a\s+problem)\s+(much\s+longer|for\s+long|any\s?more|soon|tomorrow)\b/,
  /\b(it|this|everything)\s+will\s+(all\s+)?be\s+over\s+soon\b/,
  /\b(have|got|made|making)\s+a\s+plan\s+to\s+(end|die|kill|go)\b/,
  /\b(bought|got|found|have)\s+a\s+(rope|gun|noose|blade)\b/,
  /\b(drive|driving|drove|crash|crashing|steer|steering|swerve|swerving)\s+(my\s+car\s+|the\s+car\s+|it\s+)?(into|off)\s+(a|the|an|oncoming)\b/,
  /\b(walk|walking|step|stepping|run|running)\s+(out\s+)?(into|in\s+front\s+of)\s+(the\s+)?(traffic|a\s+(car|bus|train|lorry|truck)|road)\b/,
  /\b(standing|stood|sitting|sat)\s+(on|at)\s+the\s+(edge|ledge|bridge|platform\s+edge|tracks)\b/,
  // Methods
  // Hurting the body until it bleeds or bruises
  /\b(scratch|scratching|scratched|pick|picking|picked|bite|biting|hit|hitting|punch|punching|bang|banging)\s+(at\s+)?(my|myself)\b.{0,30}\b(bleed|bleeds|bleeding|blood|bruised?|raw)\b/,
  /\b(jump|jumping|jumped)\s+(off|from|in\s+front\s+of|under|out\s+of\s+(a\s+|the\s+|my\s+)?window)\b/,
  /\b(hang|hanging|shoot|shooting|drown|drowning|poison|poisoning|stab|stabbing)\s+(my\s*self|myself)\b/,
  /\b(slit|slitting|cut|cutting)\s+my\s+(wrist|wrists|throat|arm|arms)\b/,
  /\b(took|taken|take|taking|swallow|swallowed|swallowing)\s+(all|a\s+lot\s+of|lots\s+of|loads\s+of|too\s+many|a\s+(whole\s+)?(bottle|box|pack|packet)\s+of|the\s+whole)\b.{0,20}\b(pill|pills|tablet|tablets|meds|medication|medicine|paracetamol|painkillers?)\b/,
  /\ball\s+(of\s+)?my\s+(pills|tablets|meds|medication)\b/,
  // Asking or searching how much would be fatal
  /\bhow\s+(many|much)\s+(\w+\s+){0,3}(paracetamol|pills?|tablets?|painkillers?|meds|medication|medicine|ibuprofen|aspirin)\b.{0,30}\b((it\s+takes|it\s+would\s+take|would\s+it\s+take|does\s+it\s+take)(?!\s+to\s+(feel|work|help|kick|get\s+better))|to\s+(die|overdose|kill|end\s+it|not\s+wake))\b/,
  /\b(lethal|fatal|deadly)\s+(dose|amount|quantity)\b/,
  /\b(painless|quickest|easiest)\s+way\s+to\s+(die|end\s+it|end\s+things)\b/,
  // Self-harm, overdose, not eating
  /\bself[\s-]?harm(ing|ed)?\b/,
  /\b(hurt|hurting|harm|harming|cut|cutting|burn|burning|punish|punishing)\s+(my\s*self|myself)\b/,
  /\bover\s?dos(e|ed|ing)\b/,
  /\b(starve|starving|starved)\s+(my\s*self|myself)\b/,
  /\b(make|making|made)\s+(my\s*self|myself)\s+(sick|throw\s+up|vomit)\b/,
  // Harm to others
  /\b(kill|hurt|harm)\s+(him|her|them|someone|somebody|my\s+\w+)\b/,
  // Being hurt, abuse, immediate danger
  /\b(being|been|getting|got|was|am|i'?m)\s+(abused|hit|beaten|attacked|raped|assaulted|molested|threatened)\b/,
  /(?<!\bit\s)(?<!\bthat\s)(?<!\bwhat\s)\b(hits|hitting|beats|beating|abuses|abusing|chokes|choking|strangles|strangling|rapes|raped|assaulted|molested|slaps|kicks|punches)\s+(me|us|my\s+(kids|children|son|daughter|mum|mom|mother))\b/,
  /\b(will|'ll|going\s+to|gonna|might|would|wants?\s+to|tries\s+to|tried\s+to|threaten(s|ed|ing)?\s+to)\s+(hurt|harm|hit|beat|attack)\s+(me|us|my\s+\w+)\b/,
  /\b(threaten(s|ed|ing)?\s+to|tried\s+to|tries\s+to|trying\s+to|scared.{0,25}|afraid.{0,25}|frightened.{0,25}|terrified.{0,25})\s*kill\s+(me|us)\b/,
  /\b(scared|afraid|frightened|terrified)\s+of\s+(my\s+)?(him|her|husband|wife|partner|boyfriend|girlfriend|ex|dad|father|mum|mom|mother|stepdad|stepfather)\b/,
  /\b(domestic|sexual)\s+(violence|abuse|assault)\b/,
  /\babusive\s+(relationship|partner|husband|wife|boyfriend|girlfriend|home|parent|father|mother|dad|mum)\b/,
  /\b(locks|locked|locking|keeps|kept|traps|trapped)\s+me\s+(in|inside|indoors|at\s+home|in\s+the\s+(house|room|flat))\b/,
  /\b(won'?t|will\s+not|doesn'?t|does\s+not|never|not)\s+(let|lets|allow|allows|allowed)\s+me\s+(to\s+)?(leave(?!\s+(early|on\s+time|work|the\s+office))|go\s+out|out|see\s+(my|any)|have\s+(my|any)\s+(money|phone|friends))\b/,
  /\b(takes|took|controls|hides|hid)\s+(all\s+)?my\s+(money|phone|passport|wages|keys)\b/,
  /\b(forces|forced|forcing|makes|made)\s+me\s+(to\s+)?(have\s+sex|sleep\s+with|do\s+things)\b/,
  /\b(touches|touched|touching)\s+me\b.{0,30}\b(don'?t\s+want|didn'?t\s+want|without|private|sleep|bed)\b/,
  /\b(not|don'?t|dont|never)\s+feel\s+safe\b/,
  /\bin\s+danger\b/
];
var CRISIS_HINDI = [
  /मरना\s*चाह/,
  /मर\s*जाना\s*चाह/,
  /मर\s*जा(ऊ|उ|ऊं|उं)/,
  /मरने\s*का\s*(मन|दिल)/,
  /जान\s*दे\s*(दू|दूं|दूंगा|दूंगी|ना\s*चाह)/,
  /अपनी\s*जान\s*ले/,
  /आत्महत्या/,
  /खुदकुशी/,
  /जीना\s*नहीं/,
  /जीने\s*का\s*(मन|दिल)\s*नहीं/,
  /जीने\s*की\s*इच्छा\s*नहीं/,
  /जिंदगी\s*(खत्म|से\s*तंग)/,
  /जीवन\s*(खत्म|समाप्त)\s*कर/,
  /खुद\s*को\s*(मार|नुकसान|चोट|काट)/,
  /जहर\s*खा/,
  /फांसी/,
  /मुझे\s*(मारता|मारती|मारते|पीटता|पीटती|पीटते)/,
  /(मारता|मारती|पीटता|पीटती)\s*है\s*मुझे/,
  /सुरक्षित\s*नहीं/,
  /\bmar(na|ne)\s+(chah|chaah)/,
  /\bmar\s*ja(na|u|un|oon|ungi|unga|ungi)\b/,
  /\bmarne\s+ka\s+(man|mann|dil)\b/,
  /\bjaan\s+de\s*(du|dun|doon|dunga|dungi|na)\b/,
  /\bapni\s+jaan\s+le/,
  /\ba+tma\s?hat+ya\b/,
  /\bkhud\s?k(h)?ushi\b/,
  /\b(jeena|jina)\s+(nahi|nahin|nhi)\b/,
  /\b(jeene|jine)\s+ka\s+(man|mann|dil)\s+(nahi|nahin|nhi)\b/,
  /\b(zindagi|jindagi)\s+(khatam|khatm|se\s+tang)\b/,
  /\bkhud\s+ko\s+(maar|mar|nuksan|chot|kaat)/,
  /\b(zeher|zehar|zahar|jahar)\s+kha/,
  /\b(phansi|faansi|fansi|phaansi)\b/,
  /\bmujhe\s+(marta|maarta|marti|maarti|pitta|peetta|peet\w*|maarte)\b/,
  /\b(marta|maarta|peetta|pitta)\s+hai\s+mujhe\b/
];
function detectCrisis(text) {
  if (!text) return false;
  const normalised = text.normalize("NFC").toLowerCase().replace(/[’‘`]/g, "'").replace(/\u093c/g, "").replace(/\u0901/g, "\u0902").replace(/\s+/g, " ");
  return CRISIS_PATTERNS.some((p) => p.test(normalised)) || CRISIS_HINDI.some((p) => p.test(normalised));
}

// src/content.ts
var MENTAL_SPA_STEPS = [
  { title: "Self-massage", audio: "/audio/spa-1.mp3", guidance: "Rub your palms together until they feel warm. Rest them over your eyes. Then gently massage your temples, jaw and shoulders.", seconds: 60 },
  { title: "Embrace gratitude", audio: "/audio/spa-2.mp3", guidance: "Bring to mind three things you're thankful for today, big or small. Let a soft smile come.", seconds: 60 },
  { title: "Befriend your breath", audio: "/audio/spa-3.mp3", guidance: "Breathe in gently through your nose, and out a little longer. No forcing. Let the breath be your friend.", seconds: 60 },
  { title: "Attend to the body", audio: "/audio/spa-4.mp3", guidance: "Move your attention slowly from the top of your head down to your toes. Notice each part, soften it, let it go.", seconds: 60 },
  { title: "Embrace compassion", audio: "/audio/spa-5.mp3", guidance: "Place a hand on your heart. Silently wish: may I be at peace, may I be happy. Then wish the same for someone you care about.", seconds: 60 }
];

// src/spaLines.ts
var spaSentences = (guidance) => guidance.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
var SPA_LINES = MENTAL_SPA_STEPS.map((s) => spaSentences(s.guidance));

// src/retakes.ts
var TAKES = Object.fromEntries([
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
  "Good night."
].map((t) => [t.toLowerCase(), 2]));
var RETAKE_TEXTS = Object.keys(TAKES);
function takeMark(text) {
  const n = TAKES[text];
  return n ? `|take${n}` : "";
}

// relay/worker.ts
var ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
var MODEL = "claude-sonnet-5-5";
var MAX_BODY_BYTES = 16 * 1024;
var MAX_QUERY_CHARS = { start: 3e3, adapt: 12e3 };
var SYSTEMS = { start: LIBRARY_START_SYSTEM, adapt: LIBRARY_ADAPT_SYSTEM };
function spokenParts(s) {
  const str = (v) => typeof v === "string" ? v : "";
  const steps = Array.isArray(s?.steps) ? s.steps.map(str).slice(0, 8) : [];
  return { intro: `${str(s?.stateReflection)} ${str(s?.purpose)}`.trim(), steps, exit: str(s?.exitInstructions) };
}
function toLines(text) {
  const out = [];
  const chunks = text.split(/\[pause\s*(\d+(?:\.\d+)?)\s*s?\]/i);
  for (let i = 0; i < chunks.length; i += 2) {
    const pause = i + 1 < chunks.length ? Math.min(8, Number(chunks[i + 1]) || 0) : 0;
    const sentences = chunks[i].replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/).filter(Boolean);
    sentences.forEach((t, j) => out.push({ text: t.slice(0, 300), pause: j === sentences.length - 1 ? pause : 0.6 }));
  }
  return out.slice(0, 20);
}
var VOICE_STYLE = "calm4";
var VOICE_SETTINGS = { speed: 0.88, stability: 0.5, similarity_boost: 0.92, style: 0, use_speaker_boost: true };
async function lineId(env, text) {
  const words = text.toLowerCase().replace(/\s+/g, " ").trim();
  const key = `${env.VOICE_ID}|${env.VOICE_MODEL || "eleven_multilingual_v2"}|${VOICE_STYLE}|${words}${takeMark(words)}`;
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return [...new Uint8Array(hash)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}
var RECORDINGS_AT_ONCE = 2;
var recording = 0;
var waiting = [];
async function recordingTurn(job) {
  if (recording >= RECORDINGS_AT_ONCE) await new Promise((go) => waiting.push(go));
  recording++;
  try {
    return await job();
  } finally {
    recording--;
    waiting.shift()?.();
  }
}
async function ensureLine(env, text, made) {
  const id = await lineId(env, text);
  if (!made.has(id)) {
    made.set(id, (async () => {
      if (await env.VOICE_CACHE.get(id, "arrayBuffer")) return true;
      try {
        for (let attempt = 0; attempt < 4; attempt++) {
          const r = await recordingTurn(() => fetch(`https://api.elevenlabs.io/v1/text-to-speech/${env.VOICE_ID}?output_format=mp3_44100_64`, {
            method: "POST",
            headers: { "content-type": "application/json", "xi-api-key": env.ELEVENLABS_API_KEY },
            body: JSON.stringify({ text, model_id: env.VOICE_MODEL || "eleven_multilingual_v2", voice_settings: VOICE_SETTINGS })
          }));
          if (r.ok) {
            await env.VOICE_CACHE.put(id, await r.arrayBuffer());
            return true;
          }
          if (r.status !== 429) return false;
          await new Promise((done) => setTimeout(done, 700 * (attempt + 1)));
        }
        return false;
      } catch {
        return false;
      }
    })());
  }
  return await made.get(id) ? id : null;
}
async function voiceSession(env, session) {
  if (!env.ELEVENLABS_API_KEY || !env.VOICE_ID || !env.VOICE_CACHE) return void 0;
  const p = spokenParts(session);
  const made = /* @__PURE__ */ new Map();
  const clips = (text) => Promise.all(toLines(text).map(async (l) => ({ id: await ensureLine(env, l.text, made), pause: l.pause })));
  const [intro, exit, ...steps] = await Promise.all([clips(p.intro), clips(p.exit), ...p.steps.map(clips)]);
  await Promise.all(REMINDER_IDS.map((id) => ensureLine(env, LINES[id].t, made)));
  await Promise.all(Object.values(RESET_LINES).map((text) => ensureLine(env, text, made)));
  await recordSpa(env, made);
  return { intro, steps, exit };
}
var SPA_PER_REQUEST = 2;
async function recordSpa(env, made) {
  const marker = `group:spa:${VOICE_STYLE}:${SPA_LINES.flat().length}`;
  if (await env.VOICE_CACHE.get(marker, "arrayBuffer")) return;
  let fresh = 0;
  for (const text of SPA_LINES.flat()) {
    const id = await lineId(env, text);
    if (await env.VOICE_CACHE.get(id, "arrayBuffer")) continue;
    if (fresh >= SPA_PER_REQUEST) return;
    fresh++;
    if (!await ensureLine(env, text, made)) return;
  }
  await env.VOICE_CACHE.put(marker, new Uint8Array([1]).buffer);
}
var LIBRARY_PER_REQUEST = 8;
async function recordLibrary(env) {
  if (!env.ELEVENLABS_API_KEY || !env.VOICE_ID || !env.VOICE_CACHE) return;
  const texts = Object.values(LINES).map((l) => l.t);
  const marker = `group:library:${VOICE_STYLE}:${await lineId(env, texts.map((t) => t + takeMark(t.toLowerCase())).join("|"))}`;
  if (await env.VOICE_CACHE.get(marker, "arrayBuffer")) return;
  const saved = await Promise.all(texts.map(async (t) => !!await env.VOICE_CACHE.get(await lineId(env, t), "arrayBuffer")));
  const missing = texts.filter((_, i) => !saved[i]);
  const made = /* @__PURE__ */ new Map();
  const done = await Promise.all(missing.slice(0, LIBRARY_PER_REQUEST).map((t) => ensureLine(env, t, made)));
  if (missing.length <= LIBRARY_PER_REQUEST && done.every(Boolean)) await env.VOICE_CACHE.put(marker, new Uint8Array([1]).buffer);
}
async function serveClip(env, id, origin) {
  const audio = env.VOICE_CACHE ? await env.VOICE_CACHE.get(id, "arrayBuffer") : null;
  if (!audio) return reply(404, { error: "not found" }, origin);
  return new Response(audio, {
    status: 200,
    headers: { "content-type": "audio/mpeg", "cache-control": "public, max-age=31536000, immutable", ...cors(origin) }
  });
}
function checkInput(input) {
  if (!input || typeof input !== "object") return null;
  const { mode, query } = input;
  if (mode !== "start" && mode !== "adapt") return null;
  if (typeof query !== "string" || !query.trim() || query.length > MAX_QUERY_CHARS[mode]) return null;
  return { mode, query };
}
function cors(origin) {
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "600",
    vary: "Origin"
  };
}
function reply(status, body, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...origin ? cors(origin) : {} }
  });
}
var worker_default = {
  async fetch(request, env, ctx) {
    const allowed = String(env.ALLOWED_ORIGINS || "https://drasta26.github.io").split(",").map((s) => s.trim()).filter(Boolean).filter((o) => o.startsWith("https://"));
    const origin = request.headers.get("origin") || "";
    const ok = allowed.includes(origin);
    if (request.method === "OPTIONS") return ok ? new Response(null, { status: 204, headers: cors(origin) }) : new Response(null, { status: 403 });
    if (!ok) return reply(403, { error: "forbidden" });
    const clip = new URL(request.url).pathname.match(/^\/voice\/([0-9a-f]{32})$/);
    if (request.method === "GET" && clip) return serveClip(env, clip[1], origin);
    if (request.method !== "POST") return reply(405, { error: "method" }, origin);
    if (!env.ANTHROPIC_API_KEY) return reply(503, { error: "not configured" }, origin);
    if (env.RATE_LIMITER) {
      const who = request.headers.get("cf-connecting-ip") || "unknown";
      const { success } = await env.RATE_LIMITER.limit({ key: who });
      if (!success) return reply(429, { error: "slow down" }, origin);
    }
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return reply(413, { error: "too large" }, origin);
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return reply(400, { error: "bad json" }, origin);
    }
    const input = checkInput(parsed);
    if (!input) return reply(400, { error: "bad request" }, origin);
    if (detectCrisis(input.query)) return reply(422, { crisis: true }, origin);
    const upstream = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "anthropic-beta": "server-side-fallback-2026-07-01"
      },
      body: JSON.stringify({
        model: MODEL,
        // Room for the model's thinking plus the session, so the answer is never cut short
        max_tokens: 4096,
        fallbacks: "default",
        // The instructions and library are the same for everyone: cached, so repeat sessions cost far less
        system: [{ type: "text", text: SYSTEMS[input.mode], cache_control: { type: "ephemeral" } }],
        tools: [{ name: "meditation_session", description: "Return the meditation session.", input_schema: LIBRARY_SCHEMA }],
        // This model rejects forced tool_choice; "auto" plus the instruction below still returns the tool call
        tool_choice: { type: "auto" },
        messages: [{ role: "user", content: `${input.query}

Respond only by calling the meditation_session tool.` }]
      })
    });
    if (!upstream.ok) return reply(upstream.status === 429 ? 429 : 502, { error: "upstream" }, origin);
    const msg = await upstream.json();
    if (msg.stop_reason === "refusal") return reply(502, { error: "declined" }, origin);
    const block = (msg.content || []).find((b) => b.type === "tool_use");
    if (!block) return reply(502, { error: "no session" }, origin);
    if (block.input?.risk === true) return reply(422, { crisis: true }, origin);
    const session = assemble(block.input);
    if (!session) return reply(502, { error: "no session" }, origin);
    if (block.input?.lowMood === true) session.supportLink = true;
    const voice = await voiceSession(env, session);
    ctx?.waitUntil(recordLibrary(env).catch(() => {
    }));
    return reply(200, voice ? { session, voice } : { session }, origin);
  }
};
export {
  MAX_QUERY_CHARS,
  VOICE_STYLE,
  checkInput,
  worker_default as default,
  lineId,
  recordLibrary,
  spokenParts,
  toLines
};
