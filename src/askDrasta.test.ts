import { test } from 'node:test';
import assert from 'node:assert/strict';
import { asksLeft, countAsk, checkQuestion, askSystem, ASK_PER_DAY, ASK_REFUSAL, ASK_MEDICAL, ASK_SCHEMA, fillPages, wordCount } from './askDrasta.ts';
import { detectCrisis } from './safety.ts';

test('device limit: 10 a day, resets the next day', () => {
  let raw: string | null = null;
  for (let i = 0; i < ASK_PER_DAY; i++) raw = countAsk(raw, '2026-12-20');
  assert.equal(asksLeft(raw, '2026-12-20'), 0);
  assert.equal(asksLeft(raw, '2026-12-21'), ASK_PER_DAY);
  assert.equal(asksLeft('not json'), ASK_PER_DAY);
});

test('questions are trimmed and capped', () => {
  assert.equal(checkQuestion({ question: '  How long is the sleep wind-down? ' }), 'How long is the sleep wind-down?');
  assert.equal(checkQuestion({ question: '' }), null);
  assert.equal(checkQuestion({ question: 'x'.repeat(301) }), null);
  assert.equal(checkQuestion('x'), null);
});

test('instructions keep it to PeMA and the articles, no medical advice, risk flag', () => {
  const s = askSystem();
  assert.match(s, /Answer ONLY from the sources/);
  assert.match(s, /medical/);
  assert.match(s, /risk to true/);
  assert.match(s, /<about_pema>/);
});

test('fixed refusal never trips the crisis check', () => {
  assert.equal(detectCrisis(ASK_REFUSAL), false);
});

// Pages by a word limit, standing in for the real measuring of the screen
const articlePages = (paragraphs: string[], max = 90, first = max) =>
  fillPages(paragraphs, (page, isFirst) => wordCount(page.join(' ')) <= (isFirst ? first : max));

test('articles are split into short pages, nothing lost, LNBDS piece credited with refuge spelled right', async () => {
  const { ARTICLES } = await import('./askDrasta.ts');
  const a = ARTICLES.find(x => x.id === 'five-thieves')!;
  const pages = articlePages(a.fullText!);
  const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
  for (const p of pages) assert.ok(words(p.join(' ')) <= 90, `page too long: ${words(p.join(' '))}`);
  assert.equal(words(pages.flat().join(' ')), words(a.fullText!.join(' ')));
  assert.match(a.credit!, /First published by LNBDS/);
  assert.ok(a.fullText!.at(-1)!.includes('I take refuge in'));
  assert.ok(!a.fullText!.join(' ').includes('refuse in'));
});

test('Mind Spa article in full, credited, every page short, no health claims passed on by Ask Drasta', async () => {
  const { ARTICLES, askSystem } = await import('./askDrasta.ts');
  const a = ARTICLES.find(x => x.id === 'mind-spa')!;
  assert.match(a.credit!, /First published by LNBDS/);
  for (const n of [38, 60, 90]) for (const p of articlePages(a.fullText!, n)) assert.ok(p.join(' ').split(/\s+/).length <= n + 25);
  assert.ok(!a.fullText!.some(l => l.includes('picture below')));
  assert.match(askSystem(), /Never pass on health or medical claims/);
});

test('ask: Drasta answers in the first person', () => {
  assert.match(askSystem(), /You ARE Drasta/);
  assert.match(askSystem(), /never write "Drasta's view"/);
  assert.doesNotMatch(ASK_REFUSAL, /Drasta/);
});

test('medicines and health questions get their own pointer to a pharmacist, GP or NHS 111', () => {
  assert.match(ASK_MEDICAL, /pharmacist/);
  assert.match(ASK_MEDICAL, /NHS 111/);
  assert.doesNotMatch(ASK_MEDICAL, /Drasta/);
  assert.equal(detectCrisis(ASK_MEDICAL), false);
  assert.ok(ASK_SCHEMA.required.includes('medical'));
  assert.match(askSystem(), /Set medical to true/);
});

test('sitting comfortably is a practice question, and still says when to see a professional', () => {
  const s = askSystem();
  assert.match(s, /<sitting_tips>/);
  assert.match(s, /ordinary discomfort from sitting to meditate/);
  assert.match(s, /speak to a GP or pharmacist/);
});

test('articles fill their pages: no nearly empty page in the middle, and nothing lost', async () => {
  const { ARTICLES } = await import('./askDrasta.ts');
  const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
  for (const a of ARTICLES.filter(x => x.fullText)) for (const [first, rest] of [[38, 60], [60, 95], [90, 125]]) {
    const pages = articlePages(a.fullText!, rest, first);
    assert.equal(words(pages.flat().join(' ')), words(a.fullText!.join(' ')));
    const sizes = pages.slice(1, -1).map(p => words(p.join(' ')));
    assert.ok(sizes.reduce((t, n) => t + n, 0) / sizes.length > rest * 0.6, `${a.id}: pages half empty at ${rest}`);
  }
});

test('ask names an article only by a known id, and is honest about what PeMA does not have', () => {
  assert.deepEqual(ASK_SCHEMA.properties.source.enum, ['mind-needs-you', 'mind-spa', 'five-thieves', 'none']);
  assert.match(askSystem(), /Not in PeMA: a separate grief/);
});

test('article pages: each page is tried against the space it has, and an over-long sentence still gets a page', () => {
  const firsts: boolean[] = [];
  assert.deepEqual(fillPages(['One two. Three four.', 'Five.'], (p, first) => { firsts.push(first); return p.join(' ').length <= 14; }), [['One two.'], ['Three four.'], ['Five.']]);
  assert.equal(firsts[0], true);
  assert.equal(firsts.at(-1), false);
  assert.deepEqual(fillPages(['A very long sentence that never fits. Short.'], () => false), [['A very long sentence that never fits.'], ['Short.']]);
});

test('articles are credited to LNBDS, and Ask knows they are under More', async () => {
  const { ARTICLES, ABOUT_PEMA } = await import('./askDrasta.ts');
  for (const id of ['mind-spa', 'five-thieves']) assert.equal(ARTICLES.find(a => a.id === id)!.publication, 'LNBDS');
  assert.ok(ARTICLES.every(a => a.fullText || a.url), 'every article can be opened');
  assert.match(ABOUT_PEMA, /More page: Privacy by design.*About Drasta.*Drasta.s thoughts \(articles/);
});

test('the Mental SPA settles people in before the first step', async () => {
  const { SPA_OPENING_LINES, SPA_LINES, SPA_RECORDINGS } = await import('./spaLines.ts');
  assert.equal(SPA_OPENING_LINES.length, 3);
  assert.match(SPA_OPENING_LINES[0], /^Sit comfortably/);
  assert.equal(SPA_OPENING_LINES[2], 'Now close your eyes.');
  assert.match(SPA_LINES[0][0], /^Rub your palms/);
  assert.equal(SPA_RECORDINGS.length, 16);
  const { SPA_OPENING_STAND_INS } = await import('./spaLines.ts');
  const { LINES } = await import('./library.ts');
  for (const t of SPA_OPENING_STAND_INS) assert.ok(t === null || Object.values(LINES).some(l => l.t === t), 'stand-ins are recorded library lines');
});

test("the approved Buddhist answers are in Ask's sources, word for word", async () => {
  const { askSources, BUDDHIST_ANSWERS } = await import("./askDrasta.ts");
  for (const b of BUDDHIST_ANSWERS) assert.ok(askSources().includes(b.answer));
});

test("a plainly asked Buddhist question gets the approved words; other questions do not", async () => {
  const { buddhistAnswer, BUDDHIST_ANSWERS } = await import("./askDrasta.ts");
  for (const q of ["What is impermanence?", "what is anicca", "Explain impermanence."]) assert.equal(buddhistAnswer(q), BUDDHIST_ANSWERS[0].answer, q);
  assert.equal(buddhistAnswer("What is the difference between samatha and vipassana?"), BUDDHIST_ANSWERS[1].answer);
  for (const q of ["What is impermanence doing to my marriage?", "Where should I start?", "Is samatha enough?"]) assert.equal(buddhistAnswer(q), null, q);
});

