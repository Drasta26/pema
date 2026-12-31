import { markTight } from './Pages';
import { CalendarHeart, ExternalLink, Mail, X } from 'lucide-react';
import { SESSIONS } from '../links';
import { sessionMailto, type SessionKind } from '../sessions';

// Paid time with Drasta, for people who want more than the app. Never pushy: PeMA itself stays free,
// the free taster is shown up front, and people ask by email (owner, 20 Dec: no "for prices" wording and no line about paying through Ko-fi).
export default function SessionsPanel({ onClose }: { onClose: () => void }) {
  const ask = (kind: SessionKind) => { window.location.href = sessionMailto(SESSIONS.email, kind); };
  const offers = ([
    ['one-to-one', 'One-to-one session', 'Time with Drasta, online: guided practice and your questions.', SESSIONS.oneToOnePrice, SESSIONS.oneToOneFree],
    ['training', 'Mindfulness at work, conferences or team away day', 'Drasta comes to your team or event, in person or online. Shaped around what you need.', SESSIONS.trainingPrice, ''],
  ] as const).filter(o => o[0] === 'training' || o[3].trim());

  return (
    <div ref={markTight} className="group h-full px-4 pt-3 [@media(max-height:780px)]:pt-1">
      <div className="glass-panel rounded-2xl p-4 space-y-3 [@media(max-height:780px)]:p-3 [@media(max-height:780px)]:space-y-2 group-data-[tight]:p-2.5 group-data-[tight]:space-y-1.5 text-center">
        <div className="flex items-center gap-2 text-left">
          <CalendarHeart className="w-4 h-4 text-orange-600" />
          <h2 className="flex-1 font-display text-[18px] text-stone-900">Sessions with Drasta</h2>
          <button type="button" onClick={onClose} aria-label="Close sessions" className="p-3 -m-2 rounded-full text-stone-500 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        <p className="font-display text-[20px] [@media(max-height:780px)]:text-[17px] group-data-[tight]:hidden text-amber-950">PeMA is free, and stays free</p>
        <p className="text-[14px] text-stone-600 [@media(max-height:780px)]:hidden">If you'd like to go further with a person beside you, Drasta offers a little time. Only if it helps.</p>

        {offers.map(([kind, title, detail, price, free]) => (
          <div key={kind} className="rounded-2xl border border-orange-100 bg-white/70 p-3 [@media(max-height:780px)]:py-2 group-data-[tight]:py-1.5 text-left space-y-1.5 [@media(max-height:780px)]:space-y-1">
            <h3 className="font-display text-[16px] group-data-[tight]:leading-tight text-stone-900">{title}</h3>
            <p className="text-[13px] text-stone-600 [@media(max-height:780px)]:hidden">{detail}</p>
            {free && <p className="text-[14px] text-orange-700">{free}</p>}
            {/* When space is short, a one-line price sits beside its button */}
            <div className={`space-y-1.5 [@media(max-height:780px)]:space-y-1 ${free || !price ? '' : 'group-data-[tight]:flex group-data-[tight]:items-center group-data-[tight]:justify-between group-data-[tight]:space-y-0'}`}>
              {price && <p className={free ? 'text-[13px] text-stone-700' : 'text-[14px] text-orange-700'}>{price}</p>}
              {SESSIONS.email && (
                <button type="button" onClick={() => ask(kind)} className={`${free || !price ? 'w-full' : 'w-full group-data-[tight]:w-auto'} h-11 group-data-[tight]:h-10 px-4 whitespace-nowrap rounded-2xl border border-orange-200 bg-white/80 flex items-center justify-center gap-2 text-[15px] text-orange-700 cursor-pointer`}>
                  <Mail className={`w-4 h-4 ${free ? '' : 'group-data-[tight]:max-[359px]:hidden'}`} /> Ask by email
                </button>
              )}
            </div>
          </div>
        ))}

        {SESSIONS.bookingUrl && (
          <a href={SESSIONS.bookingUrl} target="_blank" rel="noopener noreferrer" className="futuristic-btn flex items-center justify-center gap-2 w-full h-12 rounded-2xl font-display text-[16px] text-white">
            Choose a time <ExternalLink className="w-4 h-4" />
          </a>
        )}

        <p className="text-[12px] text-stone-500 group-data-[tight]:hidden">
          {SESSIONS.email && 'Asking opens your own email app, so Drasta sees your email address and can reply.'}
        </p>
        <p className="text-[12px] text-stone-500">These sessions are mindfulness practice, not therapy or medical care. If you need urgent help, please contact your local emergency or crisis service.</p>
      </div>
    </div>
  );
}
