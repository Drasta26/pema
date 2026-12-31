// द्रष्टा (Drasta)'s own content from The Mental SPA (youtube.com/channel/UCbLa2XhoMqmEwrzOhIhz-cg; the old @BeWithBreath address no longer works).
// Step names come from the "5 Steps of Mental SPA" video description; the
// guidance lines are PeMA's wording, approved by the owner on 30 Oct 2026.

export interface SpaStep {
  title: string;
  guidance: string;
  seconds: number;
  // Narration in द्रष्टा (Drasta)'s own voice (ElevenLabs voice clone, wording as approved)
  audio: string;
}

// Said and shown before step 1, so nobody is rubbing their hands before they are settled (owner's words, 28 Dec 2026)
export const MENTAL_SPA_OPENING = {
  title: 'Settle in',
  guidance: 'Sit comfortably in your favourite position, with your back and neck straight but not too stiff. Rest your hands on your knees, or in any other meditation position you find comfortable. Now close your eyes.',
  seconds: 25,
};

export const MENTAL_SPA_STEPS: SpaStep[] = [
  { title: 'Self-massage', audio: '/audio/spa-1.mp3', guidance: 'Rub your palms together until they feel warm. Rest them over your eyes. Then gently massage your temples, jaw and shoulders.', seconds: 60 },
  { title: 'Embrace gratitude', audio: '/audio/spa-2.mp3', guidance: "Bring to mind three things you're thankful for today, big or small. Let a soft smile come.", seconds: 60 },
  { title: 'Befriend your breath', audio: '/audio/spa-3.mp3', guidance: 'Breathe in gently through your nose, and out a little longer. No forcing. Let the breath be your friend.', seconds: 60 },
  { title: 'Attend to the body', audio: '/audio/spa-4.mp3', guidance: 'Move your attention slowly from the top of your head down to your toes. Notice each part, soften it, let it go.', seconds: 60 },
  { title: 'Embrace compassion', audio: '/audio/spa-5.mp3', guidance: 'Place a hand on your heart. Silently wish: may I be at peace, may I be happy. Then wish the same for someone you care about.', seconds: 60 },
];

// Om chanting is one practice (owner, 29 Dec 2026): this how-to, then his own video. Each line is already recorded
// in the guiding voice, so the words must stay exactly as they are (tested).
export const OM_VIDEO = { id: 'hkJk7LDytE4', file: '/video/om-chanting.mp4', minutes: 8 }; // 7:47; played from PeMA itself, so it can start without a tap
export const OM_HOW_TO: string[] = [
  'Sit comfortably in your favourite position, with your back and neck straight but not too stiff.',
  'You can open your eyes or stop at any time.',
  'Breathe in gently through your nose.',
  'As you breathe out, make a long, soft sound: Om.',
  'Now chant along with me.',
];

export interface GuidedVideo {
  id: string;      // YouTube id, or a short name for a film kept here
  file?: string;   // a film kept in public/video, played in PeMA itself
  credit?: string; // whose work it is based on
  title: string;
  duration: string;
  tag: string;
}

// Videos on Practise. Others sit under More > Drasta's thoughts (owner, 31 Dec 2026).
export const GUIDED_VIDEOS: GuidedVideo[] = [
  { id: 'QKld0vGIPAA', title: '5 steps of Mental SPA', duration: '3:57', tag: 'Signature' },
  { id: 'I64mcXJCnlw', title: '15-minute beginners meditation', duration: '15 min', tag: 'Beginners' },
  { id: 'uh7diEofybI', title: '30-minute beginners meditation', duration: '30 min', tag: 'Beginners' },
  { id: 'RSdBkMhAwMU', title: '1-hour beginners meditation', duration: '1 hour', tag: 'Deep practice' },
  { id: 'r0uqqfPKuGI', title: 'Guided meditation for kids', duration: '5 min', tag: 'Kids' },
];

// The word that opens the Abhidhamma film (owner, 31 Dec 2026). A light gate, checked on the device.
export const FILM_CODE = 'buddha';

export const THOUGHT_VIDEOS: (GuidedVideo & { locked?: boolean })[] = [
  { id: 'Ql0_96S9FhE', title: 'The wishing game story', duration: '2:13', tag: 'Joy' },
  { id: 'aPw0E6F7d7w', title: 'Buddham Sharanam Gachami chanting', duration: '6:32', tag: 'Calm' },
  { id: 'qGNa4T07nWQ', title: 'Tired from work? Chill and meditate', duration: '0:51', tag: 'Tired' },
  // Drasta's own film, kept in public/video and played in PeMA itself
  { id: 'abhidhamma', file: '/video/abhidhamma-main-ideas.mp4', title: 'Abhidhamma: the main ideas', duration: '16 min', tag: 'Learn',
    credit: 'A spoken retelling, based on the work of Bhikkhu Bodhi.', locked: true },
];
