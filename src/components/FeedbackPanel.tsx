import { MessageCircle, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { FEEDBACK_EMAIL } from '../links';
import { feedbackMailto } from '../feedback';

// One tap: a thumb opens the person's own email app with the rating filled in (owner, 20 Dec: no extra
// "Send feedback" step). They can add a few words in the email itself before sending.
export default function FeedbackPanel({ onClose }: { onClose: () => void }) {
  const send = (liked: boolean) => {
    if (!FEEDBACK_EMAIL) return;
    window.location.href = feedbackMailto(FEEDBACK_EMAIL, liked, '', 'v3.2');
  };
  const thumb = 'flex-auto h-16 rounded-2xl border bg-white/80 border-orange-100 text-stone-800 flex items-center justify-center gap-2 max-[359px]:gap-1.5 px-1.5 text-[15px] max-[359px]:text-[14px] cursor-pointer transition-transform active:scale-95';

  return (
    <div className="px-4 pt-3">
      <div className="glass-panel rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-4 h-4 text-orange-600" />
          <h2 className="flex-1 font-display text-[18px] text-stone-900">How is PeMA for you?</h2>
          <button type="button" onClick={onClose} aria-label="Close feedback" className="p-3 -m-2 rounded-full text-stone-500 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => send(true)} className={thumb}>
            <ThumbsUp className="w-5 h-5 shrink-0 text-orange-600" /> I like it
          </button>
          <button type="button" onClick={() => send(false)} className={thumb}>
            <ThumbsDown className="w-5 h-5 shrink-0 text-orange-600" /> Could be better
          </button>
        </div>
        <p className="text-[12px] text-stone-500 leading-snug">
          A tap opens your email app with your rating ready to send. Add a few words there if you like, but please no personal details. It goes to PeMA's private feedback inbox. We'll see the address you send from, and nothing else about you.
        </p>
      </div>
    </div>
  );
}
