// Beta code (owner, 22 Dec): opening PeMA asks for today's date as ddmmyy, the same code as on bimuti.com.
// A light gate for testers, not a password: it is checked on the device, and nothing is sent.
const PASS_KEY = 'pema.betaOpen';

export function ddmmyy(date: Date, timeZone?: string): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit', timeZone })
      .formatToParts(date).map(p => [p.type, p.value]));
  return `${parts.day}${parts.month}${parts.year}`;
}

// The UK date, or the person's own date when they are elsewhere
export function codeIsRight(code: string, now = new Date()): boolean {
  return code === ddmmyy(now, 'Europe/London') || code === ddmmyy(now);
}

// The code box on bimuti.com passes the code on (#beta=ddmmyy), so nobody types it twice
export function codeFromHash(hash: string): string | null {
  return /^#beta=(\d{6})$/.exec(hash)?.[1] ?? null;
}

// Kept only until this tab or app window is closed, so each new opening asks again but a refresh does not
let passed = false;
export function rememberPass() {
  passed = true;
  try { sessionStorage.setItem(PASS_KEY, '1'); } catch { /* storage unavailable: lasts until a refresh */ }
}

export function alreadyPassed(): boolean {
  const code = codeFromHash(location.hash);
  if (code) {
    history.replaceState(null, '', location.pathname + location.search);
    if (codeIsRight(code)) rememberPass();
  }
  if (passed) return true;
  try { return sessionStorage.getItem(PASS_KEY) === '1'; } catch { return false; }
}
