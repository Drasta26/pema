// Entry code (owner, 30 Dec): opening PeMA asks for the words "Mental Spa", capitals or not.
// A light gate for testers, not a password: it is checked on the device, and nothing is sent.
const PASS_KEY = 'pema.betaOpen';

// Spaces at the ends or doubled by a phone keyboard do not matter
export function codeIsRight(code: string): boolean {
  return code.trim().replace(/\s+/g, ' ').toLowerCase() === 'mental spa';
}

// Kept only until this tab or app window is closed, so each new opening asks again but a refresh does not
let passed = false;
export function rememberPass() {
  passed = true;
  try { sessionStorage.setItem(PASS_KEY, '1'); } catch { /* storage unavailable: lasts until a refresh */ }
}

export function alreadyPassed(): boolean {
  if (passed) return true;
  try { return sessionStorage.getItem(PASS_KEY) === '1'; } catch { return false; }
}
