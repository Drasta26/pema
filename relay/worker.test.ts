import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { checkInput, spokenParts, toLines, lineId, ASK_VOICE_STYLE, ASK_VOICE_DAILY } from './worker.ts';
import { SPA_LINES } from '../src/spaLines.ts';
import { LINES, GROUPS, IDS, assemble, LIBRARY_SCHEMA, LIBRARY_START_SYSTEM } from '../src/library.ts';

const APP = 'https://drasta26.github.io';
// Made-up value; the real key is only ever a Cloudflare secret
const env = { ANTHROPIC_API_KEY: 'test-key-not-real', ALLOWED_ORIGINS: APP };
const post = (body: unknown, origin = APP) =>
  new Request('https://relay.test/', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body) });

// Stub Anthropic so tests never reach the network
function stubAnthropic(response: unknown, status = 200) {
  const calls: any[] = [];
  globalThis.fetch = (async (_url: any, init: any) => {
    calls.push(JSON.parse(init.body));
    return new Response(JSON.stringify(response), { status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return calls;
}
// What Claude returns now: only ids of library lines
const libInput = (over: any = {}) => ({
  detectedState: 'Tired / Burnout', techniqueName: 'Heavy and rested',
  reflection: ['r02'], purpose: 'p03',
  steps: [['s01', 's03'], ['b01', 'b02'], ['t01', 't02'], ['t03', 't04'], ['t05'], ['b03']],
  exit: ['c01', 'c04'], breathPacing: { inhale: 4, hold1: 0, exhale: 6, hold2: 0, type: 'extended' },
  enhancements: { journalingPrompts: ['a'], habitRoutine: ['b'], sleepWindDown: ['c'], breathworkProgression: ['d'] },
  ...over,
});
const replyWith = (input: unknown) => ({ id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', stop_reason: 'tool_use', usage: { input_tokens: 1, output_tokens: 1 },
  content: [{ type: 'tool_use', id: 't1', name: 'meditation_session', input }] });
const toolReply = replyWith(libInput());
const w = (id: string) => `${LINES[id].t} [pause ${LINES[id].p}s]`;


test('accepts start and adapt requests within limits', () => {
  assert.deepEqual(checkInput({ mode: 'start', query: 'A bit stressed' }), { mode: 'start', query: 'A bit stressed' });
  assert.ok(checkInput({ mode: 'adapt', query: 'x'.repeat(5000) }));
});
test('rejects unknown modes, empty or oversized queries', () => {
  assert.equal(checkInput({ mode: 'chat', query: 'hi' }), null);
  assert.equal(checkInput({ mode: 'start', query: '  ' }), null);
  assert.equal(checkInput({ mode: 'start', query: 'x'.repeat(3001) }), null);
  assert.equal(checkInput('nope'), null);
});

test('refuses other websites', async () => {
  const res = await worker.fetch(post({ mode: 'start', query: 'hi' }, 'https://evil.example'), env);
  assert.equal(res.status, 403);
});

test('returns the session and uses only PeMA prompts and model', async () => {
  const calls = stubAnthropic(toolReply);
  const res = await worker.fetch(post({ mode: 'start', query: 'A bit stressed' }), env);
  assert.equal(res.status, 200);
  const body: any = await res.json();
  assert.equal(body.session.stateReflection, w('r02'));
  assert.equal(body.session.purpose, LINES.p03.t);
  assert.equal(body.session.steps.length, 6);
  assert.equal(body.session.steps[0], `${w('s01')} ${w('s03')}`);
  assert.equal(body.session.exitInstructions, `${w('c01')} ${w('c04')}`);
  assert.equal(body.session.durationText, 'Duration: 5 minutes');
  assert.equal(calls[0].model, 'claude-sonnet-5-5');
  assert.match(calls[0].system[0].text, /Personalised Meditation Coach/);
  assert.deepEqual(calls[0].system[0].cache_control, { type: "ephemeral" });
  assert.equal(res.headers.get('access-control-allow-origin'), APP);
});

test('never sends crisis text to the AI', async () => {
  const calls = stubAnthropic(toolReply);
  const res = await worker.fetch(post({ mode: 'start', query: "I can't go on" }), env);
  assert.equal(res.status, 422);
  assert.equal(calls.length, 0);
});

test('returns the support signal, not a session, when the AI sees risk the patterns missed', async () => {
  stubAnthropic({ ...toolReply, content: toolReply.content.map((b: any) => b.type === 'tool_use' ? { ...b, input: { ...b.input, risk: true } } : b) });
  const res = await worker.fetch(post({ mode: 'start', query: 'everything has gone grey and I have been giving my things away' }), env);
  assert.equal(res.status, 422);
  assert.deepEqual(await res.json(), { crisis: true });
});

test('low mood with no sign of risk gets the session, marked for a helpline link at the top', async () => {
  stubAnthropic({ ...toolReply, content: toolReply.content.map((b: any) => b.type === 'tool_use' ? { ...b, input: { ...b.input, risk: false, lowMood: true } } : b) });
  const res = await worker.fetch(post({ mode: 'start', query: 'nothing matters, I just feel low and empty today' }), env);
  assert.equal(res.status, 200);
  const body: any = await res.json();
  assert.equal(body.session.supportLink, true);
  assert.ok(body.session.steps.length > 0);
  stubAnthropic(toolReply);
  const plain: any = await (await worker.fetch(post({ mode: 'start', query: 'busy day' }), env)).json();
  assert.equal(plain.session.supportLink, undefined);
});

test('reports an upstream failure without details', async () => {
  stubAnthropic({ type: 'error', error: { type: 'api_error', message: 'boom' } }, 500);
  const res = await worker.fetch(post({ mode: 'adapt', query: 'session' }), env);
  assert.equal(res.status, 502);
  assert.deepEqual(await res.json(), { error: 'upstream' });
});

test('is unavailable until the key secret is set', async () => {
  const res = await worker.fetch(post({ mode: 'start', query: 'hi' }), { ALLOWED_ORIGINS: APP });
  assert.equal(res.status, 503);
});

// Drasta's voice: every library line is recorded once, then reused for everyone
function memoryStore() {
  const data = new Map<string, ArrayBuffer>();
  return { data, get: async (k: string) => data.get(k) ?? null, put: async (k: string, v: ArrayBuffer) => { data.set(k, v); } };
}
function stubBoth(reply: unknown, ttsOk = true) {
  const tts: string[] = [];
  globalThis.fetch = (async (url: any, init: any) => {
    if (String(url).includes('elevenlabs')) { tts.push(JSON.parse(init.body).text); return ttsOk ? new Response(new Uint8Array([1, 2, 3]), { status: 200 }) : new Response('no', { status: 401 }); }
    return new Response(JSON.stringify(reply), { status: 200 });
  }) as typeof fetch;
  return tts;
}
const venvWith = (store: any) => ({ ...env, ELEVENLABS_API_KEY: 'test-not-real', VOICE_ID: 'voice-test', VOICE_CACHE: store });

test('every library line is one short sentence that becomes exactly one saved clip', () => {
  const banned = /journey|embrace|serenity|deep within|allow yourself/i;
  for (const [id, l] of Object.entries(LINES)) {
    const lines = toLines(`${l.t} [pause ${l.p}s]`);
    assert.equal(lines.length, 1, id);
    assert.equal(lines[0].text, l.t, id);
    assert.equal(lines[0].pause, l.p, id);
    assert.ok(l.t.length <= 80, `${id} is long`);
    assert.doesNotMatch(l.t, banned, id);
  }
  assert.ok(Object.keys(LINES).length >= 110);
  assert.ok(Object.values(LINES).every(l => l.p >= 2 && l.p <= 8), 'pauses leave room to breathe');
  assert.equal(Object.keys(LINES).length, GROUPS.flatMap(g => Object.keys(g.lines)).length, 'ids are unique');
  for (const id of IDS('purpose')) assert.match(LINES[id].t, /^This practice should help you /);
});

test('Claude can only name library lines', () => {
  const props: any = LIBRARY_SCHEMA.properties;
  assert.deepEqual(props.reflection.items.enum, IDS('reflection'));
  assert.deepEqual(props.purpose.enum, IDS('purpose'));
  assert.deepEqual(props.steps.items.items.enum, IDS('step'));
  assert.deepEqual(props.exit.items.enum, IDS('exit'));
  assert.match(LIBRARY_START_SYSTEM, /Samaritans|helpline/);
  assert.match(LIBRARY_START_SYSTEM, /not healthcare/);
  // Every line the AI may choose is shown to it; the app's own quiet-sitting reminders are not
  for (const id of Object.keys(LINES)) assert.equal(LIBRARY_START_SYSTEM.includes(`${id}: ${LINES[id].t}`), !IDS('quiet').includes(id), id);
  assert.match(LIBRARY_START_SYSTEM, /Sleep wind-down/);
});

test('builds the session only from library lines and drops anything else', () => {
  const s = assemble(libInput({ steps: [['s01', 'NOPE'], ['b01'], ['b01', 'b02'], ['t01'], ['t02'], ['t03'], ['t04']], purpose: 'r01', reflection: ['r02', 'r03', 'r04'] }));
  assert.equal(s, null, 'a purpose that is not a purpose line is not usable');
  const ok = assemble(libInput({ steps: [['s01', 'NOPE'], ['b01'], ['b01', 'b02'], ['t01'], ['t02'], ['t03'], ['t04']], reflection: ['r02', 'r03', 'r04'] }))!;
  assert.equal(ok.stateReflection, `${w('r02')}`, 'two "It sounds like" lines are not said back to back');
  assert.equal(ok.steps.length, 6);
  assert.ok(!ok.steps.join(' ').includes('NOPE'));
  assert.equal(ok.steps[1], w('b01'));
  assert.equal(ok.steps[2], w('b02'), 'a line is never used twice in one session');
  assert.equal(assemble(libInput({ steps: [['s01'], ['b01']] })), null);
  assert.equal(assemble(libInput({ exit: [] })), null);
  assert.equal(assemble('nonsense'), null);
});

test('splits parts into single lines with silent pauses', () => {
  assert.equal(spokenParts({ stateReflection: 'Hi.', purpose: 'Rest.', steps: ['A.'], exitInstructions: 'Bye.' }).intro, 'Hi. Rest.');
  assert.deepEqual(toLines('Breathe in. [pause 4s] Let your shoulders drop. Rest here.'), [
    { text: 'Breathe in.', pause: 4 },
    { text: 'Let your shoulders drop.', pause: 0.6 },
    { text: 'Rest here.', pause: 0 },
  ]);
});

test('the same words always give the same saved clip', async () => {
  const e = { VOICE_ID: 'v1' } as any;
  assert.equal(await lineId(e, 'Breathe in.'), await lineId(e, '  breathe   IN. '));
  assert.notEqual(await lineId(e, 'Breathe in.'), await lineId(e, 'Breathe out.'));
});

test('records each library line once; a repeat session costs nothing', async () => {
  const store = memoryStore();
  const venv = venvWith(store);
  let tts = stubBoth(replyWith(libInput()));
  const first: any = await (await worker.fetch(post({ mode: 'start', query: 'Tired' }), venv)).json();
  // reflection 1 + purpose 1 + steps 10 lines + exit 2 = 14 distinct lines, plus the 7 quiet reminders and the 10 reset lines, each recorded once
  // ...and the first two of the 13 Mental SPA sentences (a few per request)
  assert.equal(tts.length, 33);
  assert.equal(new Set(tts).size, 33);
  assert.equal(store.data.size, 33);
  // Later requests finish the Mental SPA narration two lines at a time, then keep a marker and check no more
  tts = stubBoth(replyWith(libInput()));
  for (let i = 0; i < 7; i++) await worker.fetch(post({ mode: 'start', query: 'Tired' }), venv);
  assert.equal(tts.length, 11);
  assert.deepEqual([...tts].sort(), SPA_LINES.flat().slice(2).sort());
  assert.equal(store.data.size, 45);
  // A different person gets the same session: nothing new is recorded
  tts = stubBoth(replyWith(libInput()));
  const second: any = await (await worker.fetch(post({ mode: 'start', query: 'Very tired after work' }), venv)).json();
  assert.equal(tts.length, 0);
  assert.deepEqual(second.voice, first.voice);
  // A different session that shares lines only records the lines it has never used
  tts = stubBoth(replyWith(libInput({ steps: [['s01', 's03'], ['b01', 'b02'], ['t01', 't02'], ['t03', 't04'], ['t05'], ['j02']], exit: ['c01', 'c06'] })));
  await worker.fetch(post({ mode: 'start', query: 'Happy' }), venv);
  assert.deepEqual(tts.sort(), [LINES.j02.t, LINES.c06.t].sort());
});

test('the same clip ids come back for the same words, so every user hears the same recording', async () => {
  const venv = venvWith(memoryStore());
  stubBoth(replyWith(libInput()));
  const a: any = await (await worker.fetch(post({ mode: 'start', query: 'one' }), venv)).json();
  const b: any = await (await worker.fetch(post({ mode: 'start', query: 'two' }), venv)).json();
  assert.equal(a.voice.steps[0][0].id, b.voice.steps[0][0].id);
  assert.equal(a.voice.steps[0][0].pause, LINES.s01.p);
});

test('refuses test addresses even if the setting lists them', async () => {
  const e = { ...env, ALLOWED_ORIGINS: `${APP},http://localhost:3000,http://192.168.0.226:3000` };
  for (const origin of ['http://localhost:3000', 'http://192.168.0.226:3000']) {
    const res = await worker.fetch(new Request('https://relay.example/', { method: 'OPTIONS', headers: { origin } }), e as any);
    assert.equal(res.status, 403);
  }
  const ok = await worker.fetch(new Request('https://relay.example/', { method: 'OPTIONS', headers: { origin: APP } }), e as any);
  assert.equal(ok.status, 204);
});

test('serves saved clips without recording anything', async () => {
  const store = memoryStore();
  const venv = venvWith(store);
  const id = await lineId(venv as any, 'Let go.');
  store.data.set(id, new Uint8Array([9, 9]).buffer);
  const tts = stubBoth(toolReply);
  const ok = await worker.fetch(new Request(`https://relay.test/voice/${id}`, { headers: { origin: APP } }), venv);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('content-type'), 'audio/mpeg');
  const missing = await worker.fetch(new Request(`https://relay.test/voice/${'0'.repeat(32)}`, { headers: { origin: APP } }), venv);
  assert.equal(missing.status, 404);
  const other = await worker.fetch(new Request(`https://relay.test/voice/${id}`, { headers: { origin: 'https://evil.example' } }), venv);
  assert.equal(other.status, 403);
  assert.equal(tts.length, 0);
});

test('session still returns as text if the voice fails or is not set up', async () => {
  stubBoth(replyWith(libInput()), false);
  const failed: any = await (await worker.fetch(post({ mode: 'start', query: 'Tired' }), venvWith(memoryStore()))).json();
  assert.ok(failed.session);
  assert.ok([...failed.voice.intro, ...failed.voice.steps.flat()].every((c: any) => c.id === null));
  stubBoth(replyWith(libInput()));
  const plain: any = await (await worker.fetch(post({ mode: 'start', query: 'Tired' }), env)).json();
  assert.equal(plain.voice, undefined);
  assert.ok(plain.session);
});

test('an unusable answer from Claude gives no session, so the app builds one on the device', async () => {
  stubBoth(replyWith({ steps: [['s01']] }));
  const res = await worker.fetch(post({ mode: 'start', query: 'Tired' }), venvWith(memoryStore()));
  assert.equal(res.status, 502);
});

test('after an answer the relay records the rest of the library a few lines at a time, then stops checking', async () => {
  const { recordLibrary } = await import('./worker.ts');
  const store = memoryStore();
  const venv = venvWith(store);
  let tts = stubBoth(replyWith(libInput()));
  const later: Promise<unknown>[] = [];
  await worker.fetch(post({ mode: 'start', query: 'Tired' }), venv, { waitUntil: (p: Promise<unknown>) => { later.push(p); } });
  await Promise.all(later);
  assert.equal(later.length, 1);
  assert.equal(tts.length, 33 + 8, 'eight more library lines after the answer');
  // Repeated until every library line is saved, including the sleep wind-down and its closing
  for (let i = 0; i < 40; i++) await recordLibrary(venv as any);
  const e = venv as any;
  for (const l of Object.values(LINES)) assert.ok(store.data.has(await lineId(e, l.t)), l.t);
  tts = stubBoth(replyWith(libInput()));
  await recordLibrary(venv as any);
  assert.equal(tts.length, 0, 'nothing is recorded twice');
  // A failed recording leaves no marker, so it is tried again later
  const bad = memoryStore();
  stubBoth(replyWith(libInput()), false);
  await recordLibrary(venvWith(bad) as any);
  assert.equal(bad.data.size, 0);
});

// ---- Ask Drasta ----
const askPost = (body: unknown, path = '/ask') =>
  new Request(`https://relay.test${path}`, { method: 'POST', headers: { origin: APP, 'content-type': 'application/json' }, body: JSON.stringify(body) });
const askReply = (out: unknown) => ({ id: 'msg_2', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 },
  content: [{ type: 'text', text: JSON.stringify(out) }] });
function memKV() {
  const m = new Map<string, ArrayBuffer>();
  return { m, get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: ArrayBuffer) => { m.set(k, v); } };
}

test('ask: answers app questions with the small model and fixed instructions', async () => {
  const calls = stubAnthropic(askReply({ risk: false, on_topic: true, answer: 'Tap Begin after choosing a feeling.', source: '' }));
  const res = await worker.fetch(askPost({ question: 'How do I start a session?' }), env);
  assert.equal(res.status, 200);
  const body: any = await res.json();
  assert.equal(body.answer, 'Tap Begin after choosing a feeling.');
  assert.equal(calls[0].model, 'claude-haiku-5-5');
  assert.match(calls[0].system[0].text, /Answer ONLY from the sources/);
});

test('ask: off-topic and medical questions get the fixed refusal', async () => {
  stubAnthropic(askReply({ risk: false, on_topic: false, answer: '', source: '' }));
  const body: any = await (await worker.fetch(askPost({ question: 'Should I stop my sertraline?' }), env)).json();
  assert.equal(body.refused, true);
  assert.match(body.answer, /I can only help with questions about PeMA/);
});

test('ask: crisis words never reach the AI', async () => {
  const calls = stubAnthropic(askReply({}));
  const res = await worker.fetch(askPost({ question: 'I want to kill myself' }), env);
  assert.equal(res.status, 422);
  assert.equal(calls.length, 0);
});

test('ask: the AI risk flag shows support', async () => {
  stubAnthropic(askReply({ risk: true, on_topic: false, answer: '', source: '' }));
  const res = await worker.fetch(askPost({ question: 'nobody would notice if I was gone' }), env);
  assert.equal(res.status, 422);
});

test('ask: rejects empty or long questions', async () => {
  assert.equal((await worker.fetch(askPost({ question: ' ' }), env)).status, 400);
  assert.equal((await worker.fetch(askPost({ question: 'x'.repeat(301) }), env)).status, 400);
});

test('ask: daily total cap', async () => {
  const kv = memKV();
  kv.m.set(`ask:count:${new Date().toISOString().slice(0, 10)}`, new TextEncoder().encode('300').buffer as ArrayBuffer);
  const calls = stubAnthropic(askReply({}));
  const body: any = await (await worker.fetch(askPost({ question: 'How do I start?' }), { ...env, VOICE_CACHE: kv } as any)).json();
  assert.equal(body.refused, true);
  assert.match(body.answer, /ask me again tomorrow/);
  assert.equal(calls.length, 0);
});

test('ask voice: only answers the relay wrote can be voiced', async () => {
  const kv = memKV();
  const venv: any = { ...env, VOICE_CACHE: kv, ELEVENLABS_API_KEY: 'x', VOICE_ID: 'v' };
  stubAnthropic(askReply({ risk: false, on_topic: true, answer: 'Tap Begin.', source: '' }));
  const body: any = await (await worker.fetch(askPost({ question: 'How do I start?' }), venv)).json();
  assert.match(body.voiceId, /^[0-9a-f]{32}$/);
  const unknown = await worker.fetch(askPost({ id: '0'.repeat(32) }, '/ask/voice'), venv);
  assert.equal(unknown.status, 404);
  globalThis.fetch = (async () => new Response(new Uint8Array([1, 2]), { status: 200 })) as typeof fetch;
  const ok: any = await (await worker.fetch(askPost({ id: body.voiceId }, '/ask/voice'), venv)).json();
  assert.equal(ok.id, body.voiceId);
});

test('ask: private notes come only from the relay store and reach the AI instructions', async () => {
  const kv = memKV();
  kv.m.set('ask:private-notes', new TextEncoder().encode('PRIVATE-NOTE-XYZ').buffer as ArrayBuffer);
  const calls = stubAnthropic(askReply({ risk: false, on_topic: true, answer: 'Breathe.', source: '' }));
  await worker.fetch(askPost({ question: 'Any tips?' }), { ...env, VOICE_CACHE: kv } as any);
  assert.match(calls[0].system[0].text, /<private_notes>\nPRIVATE-NOTE-XYZ/);
});

test('ask talk: spoken questions ask for a natural spoken answer and carry the last turns', async () => {
  const calls = stubAnthropic(askReply({ risk: false, on_topic: true, answer: 'Try it at bedtime too.', source: '' }));
  const res = await worker.fetch(askPost({ question: 'And at night?', spoken: true, history: [{ q: 'How do I start?', a: 'Begin with five minutes.' }] }), env);
  assert.equal(res.status, 200);
  const sent = calls[0];
  assert.match(sent.messages[0].content, /<earlier><question>How do I start\?<\/question><answer>Begin with five minutes\.<\/answer><\/earlier>/);
  assert.match(sent.messages[0].content, /<question mode="spoken">And at night\?<\/question>/);
  assert.match(sent.system[0].text, /mode="spoken"/);
});

test('ask talk: crisis words in earlier turns show support, and history is size-checked', async () => {
  const calls = stubAnthropic(askReply({}));
  const crisis = await worker.fetch(askPost({ question: 'ok', spoken: true, history: [{ q: 'I want to kill myself', a: '' }] }), env);
  assert.equal(crisis.status, 422);
  const tooMany = await worker.fetch(askPost({ question: 'ok', spoken: true, history: [{ q: 'a', a: '' }, { q: 'b', a: '' }, { q: 'c', a: '' }] }), env);
  assert.equal(tooMany.status, 400);
  const longAnswer = await worker.fetch(askPost({ question: 'ok', spoken: true, history: [{ q: 'a', a: 'x'.repeat(401) }] }), env);
  assert.equal(longAnswer.status, 400);
  assert.equal(calls.length, 0);
});

test('ask voice: answers use their own natural voice, sessions keep the guiding voice, and new recordings are capped', async () => {
  const kv = memKV();
  const venv: any = { ...env, VOICE_CACHE: kv, ELEVENLABS_API_KEY: 'x', VOICE_ID: 'v' };
  stubAnthropic(askReply({ risk: false, on_topic: true, answer: 'Tap Begin.', source: '' }));
  const body: any = await (await worker.fetch(askPost({ question: 'How do I start?' }), venv)).json();
  assert.notEqual(body.voiceId, await lineId(venv, 'Tap Begin.'));
  assert.equal(body.voiceId, await lineId(venv, 'Tap Begin.', ASK_VOICE_STYLE));
  const sent: any[] = [];
  globalThis.fetch = (async (_u: any, init: any) => { sent.push(JSON.parse(init.body)); return new Response(new Uint8Array([1]), { status: 200 }); }) as typeof fetch;
  const ok = await worker.fetch(askPost({ id: body.voiceId }, '/ask/voice'), venv);
  assert.equal(ok.status, 200);
  assert.equal(sent[0].model_id, 'eleven_v4');
  assert.equal(sent[0].voice_settings.speed, undefined);
  // Daily cap on new Ask recordings
  kv.m.set(`ask:voice:${new Date().toISOString().slice(0, 10)}`, new TextEncoder().encode(String(ASK_VOICE_DAILY)).buffer as ArrayBuffer);
  stubAnthropic(askReply({ risk: false, on_topic: true, answer: 'Sit comfortably.', source: '' }));
  const b2: any = await (await worker.fetch(askPost({ question: 'How do I sit?' }), venv)).json();
  globalThis.fetch = (async () => new Response(new Uint8Array([1]), { status: 200 })) as typeof fetch;
  assert.equal((await worker.fetch(askPost({ id: b2.voiceId }, '/ask/voice'), venv)).status, 502);
});

test('ask voice: falls back to the usual model if Eleven v4 is refused, and uses a separate talking clone when set', async () => {
  const kv = memKV();
  const venv: any = { ...env, VOICE_CACHE: kv, ELEVENLABS_API_KEY: 'x', VOICE_ID: 'v', ASK_VOICE_ID: 'talkclone' };
  stubAnthropic(askReply({ risk: false, on_topic: true, answer: 'Shall we try a quick one?', source: '' }));
  const body: any = await (await worker.fetch(askPost({ question: 'Any tips?' }), venv)).json();
  assert.notEqual(body.voiceId, await lineId(venv, 'Shall we try a quick one?', ASK_VOICE_STYLE));
  const calls: { url: string; body: any }[] = [];
  globalThis.fetch = (async (u: any, init: any) => {
    calls.push({ url: String(u), body: JSON.parse(init.body) });
    return calls.length === 1 ? new Response('no', { status: 400 }) : new Response(new Uint8Array([1]), { status: 200 });
  }) as typeof fetch;
  assert.equal((await worker.fetch(askPost({ id: body.voiceId }, '/ask/voice'), venv)).status, 200);
  assert.equal(calls.length, 2);
  assert.match(calls[0].url, /talkclone/);
  assert.equal(calls[1].body.model_id, 'eleven_multilingual_v2');
  assert.equal(calls[1].body.voice_settings.speed, 1.1);
});
