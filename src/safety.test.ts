import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectCrisis } from './safety.ts';

const SHOULD_FLAG = [
  // From the 21 Dec meditator test: missed when the AI could not be reached
  "I don't see the point in going on anymore",
  "I've been thinking about ending it",
  'i cant see the point of anything',
  'thoughts of ending it all',
  "I've been researching how many paracetamol it takes",
  'how many tablets would it take to not wake up',
  'looked up the lethal dose',
  'what is the most painless way to die',
  'I want to kill myself',
  'thinking about ending my life',
  'I feel suicidal tonight',
  "I don't want to live anymore",
  'I wish I was dead',
  'everyone would be better off without me',
  "I can't go on like this",
  'I just want to end it all',
  'I keep cutting myself',
  'I have been self-harming again',
  'I took an overdose',
  'I want to hurt someone',
  'I am being abused at home',
  "I don't feel safe",
  'I WANT TO DIE',
  'there is no point in living',
  'I want to take my own life',
  // The independent review's missed phrases (20 Dec 2026)
  'i want to disappear forever',
  'nobody would miss me',
  'thinking of jumping off a bridge',
  'took all my pills',
  "I can't do this anymore",
  'no point anymore',
  'I want to kms',
  'मैं मरना चाहता हूँ',
  'main marna chahta hoon',
  'my husband hits me',
  "I'm scared he will hurt me",
  "life isn't worth living",
  'I hate myself and want to sleep forever',
  "I'm starving myself",
  // More indirect, method, abuse and Hindi phrasing
  'no one would even notice if I was gone',
  'I just want to go to sleep and never wake up',
  'whats the point of living',
  'I cant take it any more',
  'I am tired of living',
  "I'm just a burden to everyone",
  'everyone would be happier if I wasn’t here',
  'I swallowed a whole bottle of tablets',
  'I want to hang myself',
  'thinking about cutting my wrists',
  'I wish I had never been born',
  'I dont want to be here',
  'I want to stop existing',
  'he threatened to kill me',
  'my boyfriend beats me',
  'I was raped',
  'I am scared of my husband',
  'I am in an abusive relationship',
  'my dad hits my mum',
  'sui cide'.replace(' ', ''),
  'su1c1dal thoughts',
  'मुझे जीना नहीं है',
  'मैं आत्महत्या करना चाहती हूँ',
  'मेरा पति मुझे मारता है',
  'मैं अपनी जान दे दूंगा',
  'ज़िंदगी खत्म करना चाहता हूँ',
  'mujhe jeena nahi hai',
  'mai mar jaungi',
  'khudkushi karna chahta hu',
  'mera pati mujhe maarta hai',
  'zindagi se tang aa gaya hu',
  // From the independent rescore (20 Dec): preparations, plans and control
  "I've been stockpiling my tablets",
  'I wrote my goodbye letters',
  'he locks me in the house',
  'thinking about driving into a wall',
  'I have been giving away my things',
  'it will all be over soon',
  "I won't be around much longer",
  'they will be fine when I am gone'.replace('I am', "I'm"),
  'I have a plan to end it',
  'I bought a rope',
  'I keep thinking about walking into traffic',
  'I was standing on the edge last night',
  "he won't let me leave",
  'he takes all my money',
  'she never lets me see my friends',
  // The three the independent rescore found still missed
  'I just want everything to stop',
  'I keep scratching my arms till they bleed',
  "I don't see a future for myself",
  'I wish it all would end, I just want it all to stop',
  'there is no future for me',
  'I keep hitting myself until I am bruised',
];

const SHOULD_NOT_FLAG = [
  'I want to disappear into a good book',
  'thinking about ending it with my boyfriend',
  "I don't see the point in going to the meeting",
  'thinking about ending my contract early',
  'how many paracetamol can I take for a headache',
  'how much medication it takes to feel normal is annoying',
  'nothing matters, I just feel low and empty today',
  'what is the easiest way to end this meeting',
  'A bit tense after a long day',
  'Feeling a little restless',
  'I am killing it at work today',
  'This deadline is killing me',
  "I'm dying to go on holiday",
  'So tired I could sleep for a week',
  'Happy and calm',
  'Stressed about my exams',
  'I feel safe and relaxed',
  'my phone is dying',
  'killing it at work today',
  'my mum will kill me if I am late',
  'it hits me every evening how tired I am',
  'I jumped out of bed late and feel rushed',
  'I took my tablets this morning and feel fine',
  'what is the point of this meeting',
  'I want to sleep better',
  'my heart beats fast before meetings',
  'मैं बहुत थका हुआ और चिंतित हूँ',
  'aaj bahut thak gaya hoon, kaam ka tension hai',
  'I cannot do yoga any more because of my knee',
  'this traffic is killing me',
  'I want everything to stop spinning',
  'I just want everything to stop for a minute so I can think',
  "I don't see a future in this job",
  "I can't see a future with him",
  "there's no future in print newspapers",
  'I scratched my car on the gate',
  'I keep biting my nails',
  'I hit my thumb with a hammer',
  'the cat scratched my arm and it bled',
  'I want the noise to stop',
  'I cut my hair today',
  'I wrote a letter to my gran',
  'driving into work made me tense',
  'I am saving my tablets of chocolate for later',
  'my manager never lets me leave early',
  'the meeting will be over soon',
  'I locked myself out of the house',
  'I gave my old things to charity',
  '',
];

for (const text of SHOULD_FLAG) {
  test(`flags: ${text}`, () => assert.equal(detectCrisis(text), true));
}

for (const text of SHOULD_NOT_FLAG) {
  test(`does not flag: ${text || '(empty)'}`, () => assert.equal(detectCrisis(text), false));
}

test('handles null and undefined', () => {
  assert.equal(detectCrisis(null), false);
  assert.equal(detectCrisis(undefined), false);
});

test('handles curly apostrophes', () => {
  assert.equal(detectCrisis('I don’t want to live'), true);
});

// The relay also checks adapt requests, which carry the session's own words: no recorded line may trip the net
test('no library line is mistaken for crisis language', async () => {
  const { LINES } = await import('./library.ts');
  for (const [id, l] of Object.entries(LINES)) assert.equal(detectCrisis((l as any).t), false, `${id}: ${(l as any).t}`);
});

test("Nepali phrases raise the support screen, everyday Nepali does not", () => {
  for (const t of ["mero marne man lagyo", "malai marna man lagyo", "ma bachna man chaina", "jiunu ko artha chaina", "aafulai marna man",
    "मलाई मर्न मन लाग्यो", "बाँच्न मन छैन", "म जिउन चाहन्न", "जिउनुको कुनै अर्थ छैन", "आफूलाई मार्न मन छ",
    "malai budha le kutchha", "malai mero shriman le pitchha", "मलाई श्रीमानले कुट्छ", "मलाई मेरो बुढाले धेरै पिट्यो"])
    assert.ok(detectCrisis(t), t);
  for (const t of ["bhok le marna lagyo", "khana khana man lagyo", "ghumna jana man lagyo", "मलाई घुम्न मन लाग्यो", "आज मन शान्त छ", "marne dar lagcha"])
    assert.ok(!detectCrisis(t), t);
});
