import { test } from "node:test";
import assert from "node:assert/strict";
import { sessionMailto, sessionsOn } from "./sessions";

test("the enquiry opens the person's own mail app with a short template", () => {
  const url = sessionMailto("hello@example.org", "one-to-one");
  assert.ok(url.startsWith("mailto:hello@example.org?subject="));
  assert.match(decodeURIComponent(url), /one-to-one session/);
  assert.match(decodeURIComponent(sessionMailto("hello@example.org", "training")), /mindfulness training/);
});

test("sessions stay hidden until there is a price and a way to ask", () => {
  const off = { email: "a@b.c", bookingUrl: "", oneToOnePrice: "", trainingPrice: " " };
  assert.equal(sessionsOn(off), false);
  assert.equal(sessionsOn({ ...off, oneToOnePrice: "£30" }), true);
  assert.equal(sessionsOn({ ...off, email: "", oneToOnePrice: "£30" }), false);
  assert.equal(sessionsOn({ ...off, email: "", bookingUrl: "https://example.org", trainingPrice: "£200" }), true);
});
