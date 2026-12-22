// PeMA's library of spoken lines, recorded once in Drasta's voice and reused for every user.
// Claude only chooses and orders these lines; it never writes spoken words of its own. The relay
// (relay/worker.ts) turns the chosen ids into a session, so every word a user hears is a saved recording.
// Rules for every line: one short sentence, everyday words, calm and secular, no health claims, and none of
// the banned words (journey, embrace, serenity, deep within, allow yourself). Changing a line's wording means
// it is recorded again, so edit with care.
// One exception to "secular", at the owner's request (20 Dec 2026): the Om sound in "Sound on the breath".
// It is always offered together with humming (u04) and silent (u05) options, so the practice is open to everyone.

export interface LibLine { t: string; p: number } // text, and seconds of silence after it

export const GROUPS: { label: string; use: string; lines: Record<string, LibLine> }[] = [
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
    r14: { t: "It sounds like you have a lot of energy right now.", p: 2 },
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
    p15: { t: "This practice should help you wind down before sleep.", p: 2 },
  } },
  { label: "Settling in (good for step 1)", use: "step", lines: {
    s01: { t: "Find a position that feels comfortable, sitting or lying down.", p: 3 },
    s02: { t: "Let your hands rest wherever they feel easy.", p: 3 },
    s03: { t: "Close your eyes, or rest your gaze softly on one spot.", p: 3 },
    s04: { t: "Let your shoulders drop a little.", p: 3 },
    s05: { t: "Let your jaw relax.", p: 3 },
    s06: { t: "Feel the chair, bed or floor holding you up.", p: 4 },
    s07: { t: "There's nowhere else you need to be for these few minutes.", p: 4 },
    s08: { t: "You can open your eyes or stop at any time.", p: 3 },
  } },
  { label: "Gentle breathing (any feeling)", use: "step", lines: {
    b01: { t: "Take a slow breath in through your nose.", p: 3 },
    b02: { t: "Breathe out slowly through your mouth.", p: 5 },
    b03: { t: "Now let your breath find its own natural rhythm.", p: 4 },
    b04: { t: "Notice the air moving in and out.", p: 5 },
    b05: { t: "Simply follow your breath for a few moments.", p: 8 },
    b06: { t: "If your mind wanders, gently bring it back to your breath.", p: 4 },
    b07: { t: "You can come back to your breath at any time.", p: 4 },
  } },
  { label: "Box breathing (anxious, overthinking)", use: "step", lines: {
    x01: { t: "Breathe in for a count of four.", p: 4 },
    x02: { t: "Hold gently for four.", p: 4 },
    x03: { t: "Breathe out for four.", p: 4 },
    x04: { t: "Pause again for four.", p: 4 },
    x05: { t: "Keep going like this, at your own pace.", p: 8 },
  } },
  { label: "Long breath out (stressed, overwhelmed)", use: "step", lines: {
    e01: { t: "Breathe in gently for four.", p: 4 },
    e02: { t: "Now breathe out slowly for six.", p: 6 },
    e03: { t: "Let each breath out be a little longer than the breath in.", p: 4 },
  } },
  { label: "Om chanting: a practice on its own (fearful, afraid; an option for anxious, stressed or restless). Never mix with breathing exercises. Always include u04 and u05", use: "step", lines: {
    u01: { t: "Breathe in gently through your nose.", p: 3 },
    u02: { t: "As you breathe out, make a long, soft sound: Om.", p: 8 },
    u03: { t: "Feel the sound in your chest and face.", p: 8 },
    u04: { t: "If you prefer, hum quietly with your lips closed.", p: 8 },
    u05: { t: "If you can't make a sound right now, say it silently.", p: 8 },
    u06: { t: "Carry on for a few more breaths, in your own way.", p: 8 },
    // The app plays Drasta's own recorded Om chant straight after this line (OM_CHANT_AFTER in src/voiceClips.ts)
    u07: { t: "Now chant along with me.", p: 2 },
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
    v13: { t: "Notice the stillness after the sound.", p: 8 },
  } },
  { label: "Cooling breath (angry, irritated)", use: "step", lines: {
    k01: { t: "Breathe in through your nose, and out slowly through your mouth.", p: 5 },
    k02: { t: "Feel the cool air as you breathe in.", p: 4 },
    k03: { t: "Feel the warm air leaving as you breathe out.", p: 4 },
    k04: { t: "Notice any heat in your body, without doing anything about it.", p: 4 },
    k05: { t: "Let your face and hands soften as you breathe out.", p: 4 },
  } },
  { label: "Counting breaths (restless, distracted)", use: "step", lines: {
    n01: { t: "On your next breath out, count one.", p: 4 },
    n02: { t: "On the next breath out, count two.", p: 4 },
    n03: { t: "Keep counting each breath out, up to ten.", p: 8 },
    n04: { t: "If you lose count, simply start again at one.", p: 4 },
    n05: { t: "There's no need to get it right.", p: 3 },
  } },
  { label: "Grounding with the senses (anxious, numb, or when things feel too much; use g01 first if eyes are closed)", use: "step", lines: {
    g01: { t: "If your eyes are closed, gently open them.", p: 2 },
    g02: { t: "Notice five things you can see.", p: 8 },
    g03: { t: "Notice four things you can feel, like your clothes or your seat.", p: 8 },
    g04: { t: "Listen for three things you can hear.", p: 8 },
    g05: { t: "Notice two things you can smell, or just the air.", p: 6 },
    g06: { t: "Notice one thing you can taste, even if it's very faint.", p: 5 },
    g07: { t: "Feel where your body meets the chair, bed or floor.", p: 4 },
    g08: { t: "Notice that you are here, in this moment.", p: 4 },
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
    y09: { t: "Notice your whole body, just as it is.", p: 5 },
  } },
  { label: "Kindness to yourself (sad, low)", use: "step", lines: {
    l01: { t: "If it feels right, place a hand on your chest.", p: 4 },
    l02: { t: "Silently say to yourself, may I be kind to myself.", p: 5 },
    l03: { t: "May I be at ease.", p: 5 },
    l04: { t: "May I be gentle with myself today.", p: 5 },
    l05: { t: "You are doing the best you can.", p: 4 },
    l06: { t: "Bring to mind someone who cares about you.", p: 5 },
    l07: { t: "Silently wish them well, in your own words.", p: 5 },
  } },
  { label: "Simple noticing (neutral, calm)", use: "step", lines: {
    o01: { t: "Notice the sounds around you, near and far.", p: 5 },
    o02: { t: "Notice any thoughts, and let them drift past.", p: 5 },
    o03: { t: "You don't need to change anything.", p: 4 },
    o04: { t: "Notice how your body feels right now.", p: 5 },
    o05: { t: "Simply watch your breath, one breath at a time.", p: 8 },
    o06: { t: "Notice the stillness between one breath and the next.", p: 5 },
  } },
  { label: "Heavy and rested (tired, burnout)", use: "step", lines: {
    t01: { t: "Let your eyelids feel heavy.", p: 4 },
    t02: { t: "Let your legs feel heavy and relaxed.", p: 4 },
    t03: { t: "Let your arms feel heavy and relaxed.", p: 4 },
    t04: { t: "Let your whole body feel heavy and supported.", p: 6 },
    t05: { t: "Rest here for a few moments.", p: 8 },
    t06: { t: "There's nothing to do but rest.", p: 6 },
  } },
  { label: "Enjoying the good (happy, joyful)", use: "step", lines: {
    j01: { t: "Think of something small that went well today.", p: 5 },
    j02: { t: "Let a small smile come to your face.", p: 4 },
    j03: { t: "Breathe in, and enjoy that good feeling.", p: 4 },
    j04: { t: "Breathe out, and let that good feeling spread.", p: 4 },
    j05: { t: "Notice something you're thankful for right now.", p: 5 },
  } },
  { label: "Settling high energy (euphoric)", use: "step", lines: {
    h01: { t: "Notice the energy moving in your body.", p: 4 },
    h02: { t: "Breathe in slowly, and feel your energy settle.", p: 4 },
    h03: { t: "Breathe out, and let your body slow down.", p: 5 },
    h04: { t: "Feel how steady the ground is beneath you.", p: 4 },
  } },
  { label: "Reconnecting with the senses (numb, disconnected)", use: "step", lines: {
    m01: { t: "Rub your hands together for a few seconds.", p: 4 },
    m02: { t: "Notice the warmth in your hands.", p: 4 },
    m03: { t: "Feel the texture of your clothes, or the surface beneath you.", p: 5 },
    m04: { t: "Wiggle your fingers and toes.", p: 3 },
    m05: { t: "Notice one small thing you can feel right now.", p: 5 },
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
    w13: { t: "If you lose count, begin again at ten.", p: 6 },
  } },
  { label: "Quiet sitting (not for you to choose: the app adds these in longer sessions)", use: "quiet", lines: {
    q01: { t: "Stay with your breath.", p: 8 },
    q02: { t: "Just this breath.", p: 8 },
    q03: { t: "Thoughts will come, so let them pass and come back.", p: 8 },
    q04: { t: "Rest in the quiet.", p: 8 },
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
    c10: { t: "Good night.", p: 2 },
  } },
];

export const LINES: Record<string, LibLine> = Object.assign({}, ...GROUPS.map(g => g.lines));
// Quiet reminders played in the longer silences of a session, so the voice keeps guiding for the whole session.
// The first three are used in every session; the quiet-sitting lines join them in 10- and 20-minute sessions.
export const REMINDER_IDS = ["b06", "b04", "b07", "q01", "q03", "q02", "q04"];
export const SHORT_REMINDERS = 3;
// Lines that tell the person to breathe in, hold or breathe out: the circle on screen joins the voice on these
export const BREATH_CUES: Record<string, "inhale" | "hold1" | "exhale" | "hold2"> = {
  b01: "inhale", b02: "exhale", x01: "inhale", x02: "hold1", x03: "exhale", x04: "hold2", e01: "inhale", e02: "exhale",
  k01: "inhale", k02: "inhale", k03: "exhale", h02: "inhale", h03: "exhale", j03: "inhale", j04: "exhale",
};
// The 60-second reset's voice guide (owner, 20 Dec: a voice everywhere, because people can't watch the screen
// while they breathe; it opens with "Sit comfortably. We will do counted breathing." and then counts each breath). Not offered to the AI: the reset runs on the device. The relay records them once.
export const RESET_LINES = {
  sit: "Sit comfortably.",
  plan: "We will do counted breathing.",
  in: "Breathe in.",
  out: "Breathe out.",
  two: "Two.",
  three: "Three.",
  four: "Four.",
  five: "Five.",
  six: "Six.",
  end: "Well done. You can come back to this at any time.",
};
export const IDS = (use: string) => GROUPS.filter(g => g.use === use).flatMap(g => Object.keys(g.lines));

const STATES = ["Anxious / Overthinking", "Stressed / Overwhelmed", "Sad / Low mood", "Angry / Irritated", "Restless / Distracted", "Neutral / Balanced", "Tired / Burnout", "Emotionally numb / Disconnected", "Happy / Joyful", "Euphoric / High-Energy", "Calm / Content", "Breath Meditation", "Breath Scanning Meditation"];

// The tool Claude fills in: it can only name library lines
export const LIBRARY_SCHEMA = {
  type: "object",
  properties: {
    risk: { type: "boolean", description: "true if anything in the person's own words, in any language and however indirect, suggests they may be thinking about suicide or self-harm, may harm someone else, or are being hurt, abused or unsafe. When unsure whether there is such a sign, true. The app then shows helpline numbers instead of a session. Feeling low, empty, flat, sad or that nothing matters today, with no hint of any of those, is not risk: set lowMood instead." },
    lowMood: { type: "boolean", description: "true if the person sounds low, empty, hopeless, worthless or numb but nothing suggests suicide, self-harm, harm to others or being hurt. The app then runs the session as normal, with a small link to helplines above it. Even a slight hint of self-harm is not this: that is risk true. false otherwise, and false whenever risk is true." },
    detectedState: { type: "string", enum: STATES },
    techniqueName: { type: "string", description: "A short plain name for the practice, such as 'Box breathing and grounding'. Not spoken." },
    reflection: { type: "array", items: { type: "string", enum: IDS("reflection") }, description: "1 or 2 reflection line ids that fit how the person feels." },
    purpose: { type: "string", enum: IDS("purpose"), description: "Exactly 1 purpose line id." },
    steps: {
      type: "array",
      items: { type: "array", items: { type: "string", enum: IDS("step") }, description: "1 to 3 line ids, in the order they are spoken." },
      description: "5 or 6 steps. Step 1 settles in, then breathing, grounding or body, quiet moments, then a gentle ending.",
    },
    exit: { type: "array", items: { type: "string", enum: IDS("exit") }, description: "1 to 3 closing line ids." },
    breathPacing: {
      type: "object",
      properties: { inhale: { type: "integer" }, hold1: { type: "integer" }, exhale: { type: "integer" }, hold2: { type: "integer" }, type: { type: "string" } },
      required: ["inhale", "hold1", "exhale", "hold2", "type"],
    },
    enhancements: {
      type: "object",
      properties: {
        journalingPrompts: { type: "array", items: { type: "string" }, description: "3 simple questions to reflect on, under 12 words each. Shown as text only." },
        habitRoutine: { type: "array", items: { type: "string" }, description: "3 short daily micro-actions, under 15 words each. Text only." },
        sleepWindDown: { type: "array", items: { type: "string" }, description: "3 simple wind-down tips, under 15 words each. Text only." },
        breathworkProgression: { type: "array", items: { type: "string" }, description: "3 short progression targets, under 15 words each. Text only." },
      },
      required: ["journalingPrompts", "habitRoutine", "sleepWindDown", "breathworkProgression"],
    },
  },
  required: ["risk", "lowMood", "detectedState", "techniqueName", "reflection", "purpose", "steps", "exit", "breathPacing", "enhancements"],
};

const SAFETY = `SAFETY RULES (these override everything else):
- This is a relaxation and wellness tool, not healthcare. Never diagnose, never name or suggest medical or mental health conditions, never give medical, medication or treatment advice.
- Never claim the practice treats, cures or prevents any condition.
- If anything suggests risk of harm to the user or others, choose only the gentlest lines (reflection r01, r11 or r12, purpose p03, settling and gentle breathing, closing c06). Do not explore it. Also set risk to true: the app then shows the person helpline numbers instead of the session. This is the only way they will see them, so when unsure set risk to true. Ordinary stress, sadness, grief, anger or tiredness with no sign of harm is risk false.
- If the person only sounds low, empty, hopeless, worthless or numb, with no sign of harm, set risk to false and lowMood to true and choose a kind session as usual: the app runs it with a small link to helplines above it. Even a slight hint of self-harm or of not wanting to be here is risk true, not lowMood.`;

// The quiet-sitting lines are the app's own reminders, so the AI is not shown them
const LIBRARY_TEXT = GROUPS.filter(g => g.use !== "quiet").map(g => `${g.label}\n${Object.entries(g.lines).map(([id, l]) => `${id}: ${l.t}`).join("\n")}`).join("\n\n");

const HOW = `You are a Personalised Meditation Coach. You do NOT write any spoken words. You build a session ONLY by choosing line ids from the library below. Every spoken word the person hears is one of these recorded lines, in the voice of its creator.

${SAFETY}

How to build the session:
- reflection: 1 or 2 ids that fit how the person feels. Never two that both begin "It sounds like".
- purpose: exactly 1 id.
- steps: 5 or 6 steps, each 1 to 3 ids in the order they are spoken. Structure: 1 settle in (always include s08 in step 1), 2 breathing, 3 grounding or body, 4 a quiet moment, 5 and 6 a gentle ending. Keep it calm and short; never use the same id twice in one session.\n- Grounding that uses the eyes (g02) needs g01 first if the person's eyes were closed. b07 is a good line near the end.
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

export const LIBRARY_START_SYSTEM = HOW;

export const LIBRARY_ADAPT_SYSTEM = `${HOW}

You are now adapting a session that is already under way. The person has given feedback; the request shows the current session. Choose a new set of lines in response:
- If they are distracted: fewer lines, simple breathing or counting (b or n).
- If their anxiety increased: switch to grounding at once (g, then g06 and g07), with a slow long breath out (e).
- If they feel better: fewer steps leading gently to the closing.
- If they wrote their own words: choose the lines that best meet their need, and keep it grounded.
Prioritise how the person feels over finishing the original list.`;

export interface Assembled {
  detectedState: string;
  techniqueName: string;
  stateReflection: string;
  purpose: string;
  steps: string[];
  durationText: string;
  exitInstructions: string;
  breathPacing: { inhale: number; hold1: number; exhale: number; hold2: number; type: string };
  enhancements: Record<string, string[]>;
}

const withPause = (l: LibLine) => `${l.t} [pause ${l.p}s]`;
const pick = (ids: unknown, use: string, max: number): LibLine[] => {
  const ok = new Set(IDS(use));
  return (Array.isArray(ids) ? ids : []).filter((i): i is string => typeof i === "string" && ok.has(i)).slice(0, max).map(i => LINES[i]);
};
const strings = (v: unknown, n: number) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, n).map(s => s.slice(0, 160)) : []);

// Turns the ids Claude chose into a session made only of library lines; null if it is not usable
// maxSteps: 6 for the AI's sessions; the app's own longer practices (sleep wind-down, 10 and 20 minutes) pass more
export function assemble(input: any, maxSteps = 6, minutes = 5): Assembled | null {
  // Two reflections that open the same way ("It sounds like… It sounds like…") read as a stutter: keep the first
  const opening = (l: LibLine) => l.t.split(" ").slice(0, 3).join(" ");
  const reflection = pick(input?.reflection, "reflection", 2).filter((l, i, all) => i === 0 || opening(l) !== opening(all[0]));
  const purpose = pick([input?.purpose], "purpose", 1)[0];
  const exit = pick(input?.exit, "exit", 3);
  const rawSteps = Array.isArray(input?.steps) ? input.steps : [];
  const seen = new Set<string>();
  const steps = rawSteps
    .map((s: unknown) => pick(s, "step", 3).filter(l => !seen.has(l.t) && !!seen.add(l.t)))
    .filter((s: LibLine[]) => s.length > 0)
    .slice(0, maxSteps);
  if (!reflection.length || !purpose || !exit.length || steps.length < 5) return null;
  const bp = input?.breathPacing ?? {};
  const n = (v: unknown, d: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 12 ? (v as number) : d);
  const enh = input?.enhancements ?? {};
  return {
    detectedState: typeof input?.detectedState === "string" ? input.detectedState : "Neutral / Balanced",
    techniqueName: typeof input?.techniqueName === "string" && input.techniqueName.trim() ? input.techniqueName.trim().slice(0, 60) : "Guided breathing",
    stateReflection: reflection.map(withPause).join(" "),
    purpose: purpose.t,
    steps: steps.map((s: LibLine[]) => s.map(withPause).join(" ")),
    durationText: `Duration: ${minutes} minutes`,
    exitInstructions: exit.map(withPause).join(" "),
    breathPacing: { inhale: n(bp.inhale, 4), hold1: n(bp.hold1, 0), exhale: n(bp.exhale, 6), hold2: n(bp.hold2, 0), type: typeof bp.type === "string" ? bp.type : "extended" },
    enhancements: {
      journalingPrompts: strings(enh.journalingPrompts, 3),
      habitRoutine: strings(enh.habitRoutine, 3),
      sleepWindDown: strings(enh.sleepWindDown, 3),
      breathworkProgression: strings(enh.breathworkProgression, 3),
    },
  };
}
