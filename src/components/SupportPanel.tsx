import { useState } from 'react';
import { Heart, Share2, X, ExternalLink } from 'lucide-react';
import { APP_URL, SOCIALS, SUPPORT_URL } from '../links';

// Ways to support PeMA: fund it, share it, follow along. Never nagging, never guilt.
export default function SupportPanel({ onClose }: { onClose: () => void }) {
  const [shared, setShared] = useState('');

  const sharePema = async () => {
    const text = 'PeMA: short, personalised meditations. Private by design: your data stays on your phone.';
    try {
      if (navigator.share) {
        await navigator.share({ title: 'PeMA', text, ...(APP_URL ? { url: APP_URL } : {}) });
        setShared('Thank you for sharing');
        return;
      }
      await navigator.clipboard.writeText(APP_URL ? `${text} ${APP_URL}` : text);
      setShared('Copied, ready to paste');
    } catch {
      /* the person closed the share sheet */
    }
  };

  return (
    <div className="px-4 pt-3 [@media(max-height:620px)]:pt-1">
      <div className="glass-panel rounded-2xl p-4 space-y-3 [@media(max-height:620px)]:p-3 [@media(max-height:620px)]:space-y-1.5 text-center">
        <div className="flex items-center gap-2 text-left">
          <Heart className="w-4 h-4 text-orange-600" />
          <h2 className="flex-1 font-display text-[18px] text-stone-900">Support PeMA</h2>
          <button type="button" onClick={onClose} aria-label="Close support" className="p-3 -m-2 rounded-full text-stone-500 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        <p className="font-display text-[20px] text-amber-950">Built by one. Funded by many.</p>
        <p className="text-[14px] text-stone-600 [@media(max-height:620px)]:text-[13px] [@media(max-height:620px)]:leading-snug">Your app. Your data. Your choice. PeMA has no adverts and never sells your data. If it helps you, here's how you can help it.</p>

        {SUPPORT_URL && (
          <>
            <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" className="futuristic-btn flex items-center justify-center gap-2 w-full h-12 [@media(max-height:620px)]:h-10 rounded-2xl font-display text-[16px] text-white">
              <Heart className="w-4 h-4" /> Support privately
            </a>
            <p className="text-[12px] text-stone-500">Payments are handled securely by Ko-fi; we never see your card details. Ko-fi shares the name and email you choose with Drasta, and you can pay as a guest or keep your message private.</p>
          </>
        )}

        <button type="button" onClick={sharePema} className="w-full h-12 [@media(max-height:620px)]:h-10 rounded-2xl border border-orange-200 bg-white/80 flex items-center justify-center gap-2 text-[15px] text-orange-700 cursor-pointer">
          <Share2 className="w-4 h-4" /> {shared || 'Share PeMA with a friend'}
        </button>

        {SOCIALS.map(s => (
          <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 py-1 text-[14px] text-orange-700 underline-offset-2 hover:underline">
            {s.label} <ExternalLink className="w-3.5 h-3.5" />
          </a>
        ))}
      </div>
    </div>
  );
}
