import { test } from "node:test";
import assert from "node:assert/strict";
import { buildReminderIcs, parseTime } from "./reminder";

test("parseTime accepts times of day only", () => {
  assert.deepEqual(parseTime("07:30"), { h: 7, m: 30 });
  assert.deepEqual(parseTime("23:59"), { h: 23, m: 59 });
  assert.equal(parseTime("24:00"), null);
  assert.equal(parseTime("7.30"), null);
  assert.equal(parseTime(""), null);
});

test("the reminder repeats daily at the chosen clock time, with an alert", () => {
  const ics = buildReminderIcs("07:05", new Date(2026, 11, 19, 22, 0, 0), "test@pema")!;
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /DTSTART:20261219T070500\r\n/); // no time zone: same clock time anywhere
  assert.match(ics, /RRULE:FREQ=DAILY\r\n/);
  assert.match(ics, /BEGIN:VALARM\r\n[\s\S]*TRIGGER:PT0M\r\n[\s\S]*END:VALARM/);
  assert.match(ics, /UID:test@pema\r\n/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
  assert.ok(ics.split("\r\n").every(line => line.length <= 75), "calendar lines stay within 75 characters");
});

test("a bad time makes no file", () => {
  assert.equal(buildReminderIcs("soon"), null);
});
