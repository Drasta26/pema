// An optional daily reminder, made as a calendar file on the device. No server, no account, no notifications
// from PeMA: the person's own calendar app does the reminding, and they can delete the event there at any time.
import { APP_URL } from './links';

const pad = (n: number) => String(n).padStart(2, '0');

/** "07:30" -> { h: 7, m: 30 }, or null when it is not a time of day. */
export function parseTime(time: string): { h: number; m: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const h = Number(match[1]), m = Number(match[2]);
  return h <= 23 && m <= 59 ? { h, m } : null;
}

/**
 * A calendar file with one event that repeats every day at the chosen time, with an alert at that moment.
 * The time has no time zone on purpose ("floating"), so it stays at the same clock time wherever the person is.
 */
export function buildReminderIcs(time: string, from: Date = new Date(), uid: string = `${Date.now()}@pema`): string | null {
  const t = parseTime(time);
  if (!t) return null;
  const day = `${from.getFullYear()}${pad(from.getMonth() + 1)}${pad(from.getDate())}`;
  const stamp = from.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const link = APP_URL || '';
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PeMA//Daily reminder//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${day}T${pad(t.h)}${pad(t.m)}00`,
    'DURATION:PT5M',
    'RRULE:FREQ=DAILY',
    'SUMMARY:A few quiet minutes with PeMA',
    `DESCRIPTION:Take a few minutes for yourself.${link ? ` ${link}` : ''}`,
    ...(link ? [`URL:${link}`] : []),
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:A few quiet minutes with PeMA',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
