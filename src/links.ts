// Owner-set links. Leave a value empty and the matching button stays hidden,
// so PeMA never shows a link that goes nowhere.

// Private feedback inbox (an addy.io alias, which forwards to the owner without revealing their address)
export const FEEDBACK_EMAIL = 'dwib6cf3@anonaddy.me';

// "Support privately": the owner's personal Ko-fi page (supporter chooses the amount), same as RentUK
export const SUPPORT_URL = 'https://ko-fi.com/drasta_uk';

// Where people can get PeMA once it is hosted (also used on share cards)
export const APP_URL = 'https://pema.bimuti.com';

// Owner's channels
export const SOCIALS: { label: string; url: string }[] = [
  { label: 'YouTube: The Mental SPA', url: 'https://www.youtube.com/channel/UCbLa2XhoMqmEwrzOhIhz-cg' },
];

// Paid one-to-one sessions and mindfulness trainings with Drasta (owner's decision, 20 Dec 2026). The app itself
// stays free. Leave both prices empty and the "Sessions with Drasta" card stays hidden. Prices are shown as written,
// e.g. '£30' or 'Pay what you can, suggested £30'. bookingUrl is optional (a booking page); without it people ask by email.
export const SESSIONS = {
  email: FEEDBACK_EMAIL,
  oneToOnePrice: '',
  trainingPrice: '',
  bookingUrl: '',
  payBy: 'Ko-fi',
};
