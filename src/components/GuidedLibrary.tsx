import { useState } from 'react';
import { Headphones, Play, Sparkles, ChevronRight, Wind, Moon, Bell, Users, X } from 'lucide-react';
import { GUIDED_VIDEOS } from '../content';
import { markTight } from './Pages';

const TILE_GRADIENTS = [
  'linear-gradient(135deg, #ff6b4a, #e8458b)',
  'linear-gradient(135deg, #ffb547, #ff6b4a)',
  'linear-gradient(135deg, #e8458b, #7a2a6e)',
  'linear-gradient(135deg, #ffcd66, #f2577a)',
];

interface PractiseProps {
  onStartSpa: () => void;
  onStartReset: () => void;
  onStartOm: () => void;
  onStartSleep: () => void;
  onStartTimer: () => void;
  onStartCircle?: () => void; // absent until Sit together is live
}

// One page for every practice: the signature Mental SPA first, the 60-second reset,
// then द्रष्टा (Drasta)'s guided videos. Nothing loads from YouTube until a video is opened.
export default function Practise({ onStartSpa, onStartReset, onStartOm, onStartSleep, onStartTimer, onStartCircle }: PractiseProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const playing = GUIDED_VIDEOS.find(v => v.id === playingId);

  return (
    <div ref={markTight} className="group h-full px-4 py-1 flex flex-col justify-evenly gap-2.5 [@media(max-height:640px)]:gap-1.5 animate-fade-in">
      <h1 className="font-display text-[24px] text-amber-950 text-center [@media(max-height:720px)]:hidden">Practise</h1>

      <button
        type="button"
        onClick={onStartSpa}
        className="w-full text-left rounded-2xl px-4 py-3 text-white cursor-pointer transition-transform duration-300 active:scale-[0.99] shadow-lg mood-chip-on"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="flex items-center gap-1.5 text-[12px] text-white/90">
              <Sparkles className="w-3.5 h-3.5" /> Signature · 5 minutes <span className="max-[359px]:hidden">· in Drasta's voice</span>
            </span>
            <span className="block font-display text-[20px] text-white mt-0.5">The Mental SPA</span>
            <span className="block text-[13px] text-white/90">Five gentle steps for peace, joy and love</span>
          </div>
          <ChevronRight className="w-5 h-5 text-white shrink-0" />
        </div>
      </button>

{/* The 60-second reset, Om chanting (how-to, then Drasta's video), the sleep wind-down and, once live, Sit together, side by side */}
      <div className={`grid gap-1.5 ${onStartCircle ? 'grid-cols-4' : 'grid-cols-3'}`}>
        {([
          { id: 'reset-card', go: onStartReset, title: '60-second reset', sub: 'Six slow breaths', bg: 'linear-gradient(135deg, #ffb547, #ff6b4a)', icon: <Wind className="w-5 h-5 text-white" /> },
          { id: 'om-card', go: onStartOm, title: 'Om chanting', sub: 'Chant along, 8 min', bg: 'linear-gradient(135deg, #e8458b, #ff6b4a)', icon: <span className="text-white text-[20px] leading-none">ॐ</span> },
          { id: 'sleep-card', go: onStartSleep, title: 'Sleep wind-down', sub: 'For bedtime, 10 min', bg: 'linear-gradient(135deg, #7a2a6e, #e8458b)', icon: <Moon className="w-5 h-5 text-white" /> },
          ...(onStartCircle ? [{ id: 'circle-card', go: onStartCircle, title: 'Sit together', sub: 'With others', bg: 'linear-gradient(135deg, #ffb547, #e8458b)', icon: <Users className="w-5 h-5 text-white" /> }] : []),
        ]).map(c => (
          <button
            key={c.id}
            id={c.id}
            type="button"
            onClick={c.go}
            aria-label={`${c.title}. ${c.sub}`}
            className="flex flex-col items-center gap-0.5 rounded-2xl px-1 py-2 [@media(max-height:640px)]:py-1.5 glass-panel cursor-pointer text-center"
          >
            <span aria-hidden className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center" style={{ background: c.bg }}>{c.icon}</span>
            <span className="block font-display text-[13px] leading-tight text-stone-900">{c.title}</span>
            {/* The detail line shows only where there is room; the label above carries it for screen readers */}
            <span className="block text-[12px] leading-tight text-stone-500 [@media(max-height:720px)]:hidden">{c.sub}</span>
          </button>
        ))}
      </div>

      {/* Silent timer for people who already have a practice (owner, 22 Dec) */}
      <button
        id="timer-card"
        type="button"
        onClick={onStartTimer}
        className="w-full min-h-10 flex items-center gap-2.5 rounded-2xl px-3 py-1 glass-panel cursor-pointer text-left"
      >
        <span aria-hidden className="w-7 h-7 shrink-0 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #ffb547, #e8458b)' }}><Bell className="w-4 h-4 text-white" /></span>
        <span className="flex-1 min-w-0 text-[13px] text-stone-600"><span className="font-display text-[14px] text-stone-900">Silent timer</span> · 5 to 60 min<span className="max-[359px]:hidden">, with a bell</span></span>
        <ChevronRight className="w-4 h-4 text-orange-500 shrink-0" />
      </button>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-[17px] text-stone-900">By द्रष्टा (Drasta)</h2>
          <span className="text-[12px] text-stone-500">Swipe<span className="max-[359px]:hidden"> for more</span> →</span>
        </div>
        {/* Four at a time (two by two), or one row of two on short screens so nothing slips under the menu; swipe sideways for more */}
        <div className="grid grid-rows-2 group-data-[tight]:grid-rows-1 [@media(max-height:680px)]:grid-rows-1 grid-flow-col auto-cols-[calc(50%-4px)] gap-2 overflow-x-auto snap-x snap-mandatory scroller-none" aria-label="By Drasta, swipe for more">
          {GUIDED_VIDEOS.map((v, i) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setPlayingId(v.id)}
              aria-label={`${v.title}, ${v.duration}`}
              className={`flex flex-col text-left glass-panel rounded-xl overflow-hidden cursor-pointer ${i % 2 === 0 ? 'snap-start' : ''}`}
            >
              <div className="relative h-12 flex items-center justify-center" style={{ background: TILE_GRADIENTS[i % TILE_GRADIENTS.length] }}>
                {v.audio ? <Headphones className="w-5 h-5 text-white" /> : <Play className="w-5 h-5 text-white" />}
                <span className="absolute bottom-1 right-1.5 text-[11px] text-white">{v.duration}</span>
              </div>
              <span className="px-2 py-1.5 text-[13px] text-stone-800 leading-tight line-clamp-2 min-h-[2.6em]">{v.title}</span>
            </button>
          ))}
        </div>
      </div>

      {playing && (
        <div className="absolute inset-0 z-20 flex flex-col justify-center gap-3 px-3 bg-[#2a1036]/85 backdrop-blur-sm animate-fade-in">
          {playing.audio ? (
            <div className="rounded-2xl p-5 mood-chip-on flex flex-col items-center gap-4">
              <Headphones className="w-12 h-12 text-white" />
              <audio className="w-full" src={playing.audio} controls autoPlay aria-label={playing.title} />
            </div>
          ) : (
          <div className="rounded-2xl overflow-hidden aspect-video bg-black">
            {/* YouTube's privacy-enhanced (no-cookie) player, started only when the viewer taps play */}
            <iframe
              className="w-full h-full"
              src={`https://www.youtube-nocookie.com/embed/${playing.id}?rel=0&playsinline=1&autoplay=1`}
              title={playing.title}
              allow="encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
          )}
          <span className="block text-[15px] text-white text-center">{playing.title}</span>
          <span className="block text-[12px] text-white/80 text-center">{playing.audio ? "In Drasta's voice." : 'Tap play. This video plays from YouTube.'}</span>
          <button
            type="button"
            onClick={() => setPlayingId(null)}
            className="mx-auto flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white/90 text-[15px] text-stone-900 cursor-pointer"
          >
            <X className="w-4 h-4" /> Close
          </button>
        </div>
      )}
    </div>
  );
}
