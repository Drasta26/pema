// Whether the circle counts breaths during a step: only when the words ask for a paced breath. It used to count
// whenever "breath" appeared, so it counted while Drasta said "let your breath find its own natural rhythm"
// (test, 30 Dec 2026). A spoken breath cue still leads the circle while it is being said.
const PACED = /\bbreathe (gently |slowly )?(in|out)\b|\bslow breath (in|out)\b|\bfor (four|six)\b|breath out be a little longer|keep going like this/i;
const OWN_PACE = /own natural rhythm/i;
export const countsBreaths = (step: string): boolean => PACED.test(step) && !OWN_PACE.test(step);
