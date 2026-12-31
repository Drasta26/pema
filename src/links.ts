// Owner-set links. Leave a value empty and the matching button stays hidden,
// so PeMA never shows a link that goes nowhere.

// Feedback inbox: drasta@bimuti.com, forwarded by Cloudflare Email Routing without revealing the owner's address
export const FEEDBACK_EMAIL = 'drasta@bimuti.com';

// "Support privately": the owner's personal Ko-fi page (supporter chooses the amount), same as RentUK
export const SUPPORT_URL = 'https://ko-fi.com/drasta_uk';

// Where people can get PeMA once it is hosted (also used on share cards)
export const APP_URL = 'https://pema.bimuti.com';

// Owner's channels
export const ABOUT_URL = 'https://bimuti.com/about.html';

export const SOCIALS: { label: string; url: string }[] = [
  { label: 'YouTube: The Mental SPA', url: 'https://www.youtube.com/channel/UCbLa2XhoMqmEwrzOhIhz-cg' },
];

// Paid one-to-one sessions and mindfulness trainings with Drasta (owner's decision, 20 Dec 2026). The app itself
// stays free. Leave both prices empty and the "Sessions with Drasta" card stays hidden. Prices are shown as written.
// Owner (20 Dec 2026): no prices shown. A first 10-minute taster is free; for longer sessions people email. Owner (20 Dec, later): do not say "for prices", and no line about paying through Ko-fi.
// Trainings are shown as "Mindfulness at work, conferences or team away day" (owner, 20 Dec). No price was given, so none is shown. bookingUrl is optional (a booking page);
// without it people ask by email.
export const SESSIONS = {
  email: FEEDBACK_EMAIL,
  oneToOnePrice: 'For half-hour or one-hour sessions, email Drasta.',
  oneToOneFree: 'Your first 10-minute taster session is free.',
  trainingPrice: '',   // no price line (owner, 31 Dec 2026)
  bookingUrl: '',
};
