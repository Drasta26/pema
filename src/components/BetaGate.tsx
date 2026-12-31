import { useState, type FormEvent, type ReactNode } from 'react';
import { alreadyPassed, codeIsRight, rememberPass } from '../betaGate';
import { FEEDBACK_EMAIL } from '../links';

// Asks for the beta code before PeMA opens. The app itself does not start until then, and saved history is
// never touched. No helpline link on this page (owner, 31 Dec 2026).
export default function BetaGate({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(alreadyPassed);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  if (open) return <>{children}</>;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (codeIsRight(code)) { rememberPass(); setOpen(true); return; }
    setMessage(code.trim() ? 'That code is not right. Please try again.' : 'Please enter the entry code.');
  };

  return (
    <main className="min-h-[100dvh] flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-[340px] rounded-3xl bg-[#fff3ee] px-5 py-6 text-center shadow-2xl">
          <form onSubmit={submit} noValidate>
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-orange-200 bg-amber-100 text-3xl" aria-hidden="true">🧘</div>
            <h1 className="mt-2 font-display text-2xl font-semibold text-stone-900">PeMA beta</h1>
            <p id="beta-help" className="mt-1 text-[15px] text-stone-600">Enter the entry code or today's code.</p>
            <input
              value={code}
              onChange={e => { setCode(e.target.value); setMessage(''); }}
              type="text" autoComplete="off" autoCapitalize="words" autoCorrect="off" spellCheck={false} maxLength={30} autoFocus
              aria-label="Entry code" aria-describedby="beta-help beta-message" aria-invalid={message ? true : undefined}
              className="mt-3 h-[52px] w-full max-w-[220px] rounded-2xl border-2 border-orange-200 bg-white text-center text-xl font-bold text-stone-900 focus:border-orange-700 focus:outline-none"
            />
            <p id="beta-message" role="alert" className="mt-2 mb-3 min-h-[1.3em] leading-snug text-sm font-semibold text-orange-700">{message}</p>
            <button type="submit" className="mt-1 min-h-[46px] w-full rounded-xl bg-stone-900 font-semibold text-white cursor-pointer">Open PeMA</button>
            <p className="mt-3 text-[13px] text-stone-600">No code? <a className="font-semibold text-orange-700 underline" href={`mailto:${FEEDBACK_EMAIL}?subject=PeMA`}>Email Drasta</a></p>
          </form>
      </div>
    </main>
  );
}
