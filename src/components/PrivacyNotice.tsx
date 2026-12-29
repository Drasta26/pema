import { FEEDBACK_EMAIL } from '../links';
import BlockPages from './Pages';

// Plain-English privacy notice (19 Dec 2026). Every sentence must stay true to what the code does.
// Owner to have it checked by a qualified person before PeMA is promoted (see docs/DPIA-draft.md).
export default function PrivacyNotice({ onDone }: { onDone: () => void }) {
  const item = 'text-[13px] text-stone-700 leading-snug';
  return (
    <BlockPages onDone={onDone} blocks={[
      <p key="1" className={item}><strong>Who.</strong> PeMA is a personal project by द्रष्टा (Drasta). Questions: <a className="underline" href={`mailto:${FEEDBACK_EMAIL}?subject=PeMA`}>{FEEDBACK_EMAIL}</a>.</p>,
      <p key="2" className={item}><strong>On your device only.</strong> Your history, moods, notes and settings stay in this browser. There are no accounts, no analytics and no adverts. We cannot see them.</p>,
      <p key="3" className={item}><strong>Personalised sessions.</strong> When you start or change one, the feeling you choose and any words you type or speak go through PeMA's relay (run on Cloudflare) to Anthropic's AI, which picks lines from PeMA's recorded library. PeMA does not store or log them. Anthropic processes them to give the answer, under its own terms. Please don't type names or other personal details.</p>,
      <p key="4" className={item}><strong>Ask Drasta.</strong> Questions you ask go the same way, through the relay to Anthropic's AI, and are not stored or logged. The answer's words are kept by the relay so Drasta's voice can read them if you tap Hear Drasta; they hold nothing about you. If you talk to Ask, your phone turns your voice into words (on some phones through Apple or Google); only the words and the last two questions and answers of that talk are sent, so follow-ups make sense, and they are not stored.</p>,
      <p key="5" className={item}><strong>Sit together.</strong> If you join a group sit, a small PeMA service on Cloudflare keeps a random number for you, when your app was last in touch and the emoji you choose. Others see totals only. It holds nothing about who you are and is wiped within an hour of the sit ending. The video plays from YouTube.</p>,
      <p key="5b" className={item}><strong>If you might be in danger.</strong> When your words suggest this, PeMA shows people you can contact instead of a session. Words on PeMA's own list of warning phrases are never sent anywhere.</p>,
      <p key="6" className={item}><strong>Other connections.</strong> Drasta's voice lines come from the relay and are the same for everyone. Guided videos load from YouTube's no-cookie player only when you tap play, start Om chanting or join a group sit. If you speak your check-in, your phone's browser turns your voice into words, and on some phones it sends the sound to Apple or Google to do so; PeMA never receives the sound. Feedback opens your own email app. Support goes through Ko-fi. Cloudflare, which delivers this site, counts visits on its own servers. We use the totals only and never try to find out who visited.</p>,
      <p key="7" className={item}><strong>Your choice.</strong> Personalised sessions are optional: the 60-second reset, the silent timer, the Mental SPA and offline sessions send nothing.</p>,
      <p key="8" className={item}><strong>Your rights.</strong> Export, restore or delete everything in Your data. Removing PeMA from your device removes it all.</p>,
      <p key="9" className="text-[12px] text-stone-500">PeMA is a relaxation tool, not a health service. Updated 29 December 2026.</p>,
    ]} />
  );
}
