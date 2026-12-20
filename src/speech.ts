// Speaking the check-in. The phone's own browser turns the voice into text (Web Speech API); PeMA only ever
// gets the text, which then goes through the same crisis check and session matching as typed words.
// Honest limit: some browsers send the sound to their maker (Apple or Google) to recognise it, so the person
// is told once before the microphone is first used (pema.speechOk).

type Rec = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};

const ctor = (): (new () => Rec) | undefined =>
  typeof window === 'undefined' ? undefined : ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

export const speechSupported = (): boolean => !!ctor();

const OK_KEY = 'pema.speechOk';
export const speechAgreed = (): boolean => { try { return localStorage.getItem(OK_KEY) === '1'; } catch { return false; } };
export const agreeToSpeech = (): void => { try { localStorage.setItem(OK_KEY, '1'); } catch { /* private mode */ } };

// What to tell the person when listening fails, in plain words
export function speechProblem(code: string): string {
  if (code === 'not-allowed' || code === 'service-not-allowed') return 'The microphone is switched off for PeMA. You can type instead.';
  if (code === 'no-speech') return "I didn't catch that. Tap the microphone and try again, or type.";
  if (code === 'network') return 'Speaking needs a connection on this phone. You can type instead.';
  if (code === 'aborted') return '';
  return "Speaking didn't work this time. You can type instead.";
}

// Joins what the browser has heard so far into one line
export function heardText(results: ArrayLike<ArrayLike<{ transcript: string }>>): string {
  let out = '';
  for (let i = 0; i < results.length; i++) out += results[i][0]?.transcript ?? '';
  return out.replace(/\s+/g, ' ').trim();
}

export interface Listening { stop(): void; cancel(): void }

// Starts listening. onText gets the words so far; onDone gets the final words (possibly empty) and any problem.
export function listen(onText: (text: string) => void, onDone: (text: string, problem: string) => void, lang?: string): Listening | null {
  const C = ctor();
  if (!C) return null;
  const rec = new C();
  rec.lang = lang || (typeof navigator !== 'undefined' && navigator.language) || 'en-GB';
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  let text = '', problem = '', finished = false, cancelled = false;
  rec.onresult = e => { text = heardText(e.results); onText(text); };
  rec.onerror = e => { problem = speechProblem(String(e?.error ?? '')); };
  rec.onend = () => { if (finished) return; finished = true; if (!cancelled) onDone(text, text ? '' : problem); };
  try { rec.start(); } catch { onDone('', speechProblem('')); return null; }
  return { stop: () => rec.stop(), cancel: () => { cancelled = true; rec.abort(); } };
}
