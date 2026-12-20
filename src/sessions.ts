// The email a person sends to ask about a paid session. It opens in their own mail app: PeMA sends nothing itself.
export type SessionKind = 'one-to-one' | 'training';

export function sessionMailto(to: string, kind: SessionKind): string {
  const subject = kind === 'training' ? 'PeMA: mindfulness at work, a conference or a team away day' : 'PeMA: one-to-one session';
  const body = kind === 'training'
    ? 'Hello Drasta,\n\nI would like to ask about mindfulness at work, a conference or a team away day.\n\nWhat kind of event:\nWho it is for:\nRoughly how many people:\nDates that could work:\n'
    : 'Hello Drasta,\n\nI would like to book a one-to-one session.\n\nDays and times that suit me:\nMy time zone:\n';
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** The card and page show only when there is a way to ask and at least one price to show. */
export function sessionsOn(s: { email: string; bookingUrl: string; oneToOnePrice: string; trainingPrice: string }): boolean {
  return !!(s.email || s.bookingUrl) && !!(s.oneToOnePrice.trim() || s.trainingPrice.trim());
}
