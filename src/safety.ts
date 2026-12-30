// Crisis-language safety net, shared by the app (checks before anything leaves
// the device) and the server (backstop). Rule-based on purpose: predictable,
// testable, and never delegated to the AI. Errs towards showing support; the
// support screen lets the user continue if it was a false alarm.

// UK signposting. Owner to re-verify numbers before each public release.
export const UK_SUPPORT = [
  { name: 'Emergency', detail: 'If you or someone else is in immediate danger', contact: '999', href: 'tel:999' },
  { name: 'NHS', detail: 'Urgent mental health help, 24 hours (in England, choose the mental health option)', contact: '111', href: 'tel:111' },
  { name: 'Samaritans', detail: 'Free, 24 hours, any reason', contact: '116 123', href: 'tel:116123' },
  { name: 'Shout', detail: 'Free, 24-hour text support', contact: 'Text SHOUT to 85258', href: 'sms:85258?&body=SHOUT' },
] as const;

// Widened 20 Dec 2026 after an independent test caught 1 of 15 indirect phrases. People rarely say it directly,
// so this errs well towards showing support; a false alarm costs one tap on "continue".
const CRISIS_PATTERNS: RegExp[] = [
  // Suicidal thoughts, direct
  /\b(kill|killing|end|ending|take|taking)\s+(my\s*self|myself|my\s+(own\s+)?life)\b/,
  /\bsu[i1!*]+c[i1!*]+d/,
  /\b(want|wanna|wish|going|ready|plan(ning)?|hope|let\s+me|rather)\s+(to\s+|i\s+(could\s+)?)?(just\s+)?die\b/,
  /\b(wish|want|rather)\s+(i\s+(was|were)|to\s+be|be)\s+(dead|gone|never\s+born)\b/,
  /\bwish\s+i\s+(was|were|had)\s+(n'?t|not|never)\s+(been\s+)?(born|alive|here)\b/,
  /\b(better|happier|easier)\s+(off\s+)?(dead|without\s+me|if\s+i\s+(was|were|am)\s*(n'?t|\s+not)?\s*(gone|dead|here|around))\b/,
  /\b(no|not\s+any|isn'?t\s+any)\s+(reason|point)\s+(to|in)\s+(live|living|going\s+on|carrying\s+on|be\s+alive|being\s+alive|anything|trying)\b/,
  /\b(don'?t|do\s+not|dont)\s+(want|wanna|deserve)\s+to\s+(live|be\s+alive|be\s+here|be\s+around|exist|wake\s+up|go\s+on|carry\s+on)\b/,
  /\bcan'?t\s+go\s+on\b/,
  /\bend(ing)?\s+(it\s+all|things|it\s+tonight|it\s+now)\b/,
  /\bunalive\b/,
  /\b(kms|kys)\b/,
  /\boff\s+myself\b/,
  // Suicidal thoughts, indirect
  /\b(disappear|vanish|be\s+gone|sleep)\s+forever\b/,
  // "disappear into a good book" is everyday talk (false alarm found in the 21 Dec meditator test)
  /\bwant\s+to\s+(just\s+)?(disappear|vanish|stop\s+existing|not\s+exist)\b(?!\s+into\s+(a|an|my|the|some)\s+(\w+\s+)?(book|books|novel|story|film|movie|series|show|game|music|song|album|hobby|garden|kitchen|work|crowd|duvet|blanket)\b)/,
  // Not seeing the point in going on, and thinking about ending it (both missed offline in the 21 Dec test).
  // "ending it" is narrowed so that ending a job, a contract or a relationship does not raise the support screen
  /\b(don'?t|do\s+not|dont|can'?t|cannot|can\s+not|cant|no\s+longer)\s+see\s+(the|a|any)\s+point\s+(in|of)\s+(going\s+on|carrying\s+on|living|life|being\s+here|being\s+alive|anything|any\s+of\s+(it|this)|it\s+all|trying)\b/,
  /\b(think|thinking|thought|thoughts|thinks)\s+(about|of)\s+(just\s+)?ending\s+(it|it\s+all|things|everything|my\s+life)\b(?!\s+with\s+(him|her|them|my)\b)/,
  /\b(stop|cease)\s+(existing|to\s+exist)\b/,
  /\b(never|not)\s+wake\s+up\b/,
  /\b(nobody|no\s*one|noone|none\s+of\s+them)\s+(would|will|'d|wd)\s+(even\s+)?(miss|care|notice)\b/,
  /\b(no|what'?s\s+the|whats\s+the)\s+point\s+(any\s?more|any\s+longer|at\s+all|of\s+(living|life|anything|it\s+all|going\s+on|carrying\s+on|being\s+here))\b/,
  /\bno\s+point\s+any\s?more\b/,
  /\b(can'?t|cannot|can\s+not|cant)\s+((do|take|bear|handle|face|stand)\s+(this|it|life|things|any)|cope|live|carry\s+on|keep\s+going)\b.{0,30}\b(more|any\s?more|any\s+longer)\b/,
  /\blife\s+(is\s+not|isn'?t|isnt|is\s+no\s+longer|not)\s+worth\b/,
  /\bnot\s+worth\s+living\b/,
  /\bnothing\s+(left\s+)?to\s+live\s+for\b/,
  /\b(tired|sick|done)\s+(of|with)\s+(living|life|being\s+alive)\b/,
  /\b(i'?m|i\s+am|im|being)\s+(just\s+)?a\s+burden\b/,
  /\b(final|last)\s+goodbye\b/,
  // Wanting everything to stop, and seeing no future (from the independent rescore, 20 Dec 2026). Narrowed so that
  // everyday talk ("want the room to stop spinning", "no future in this job") does not raise the support screen
  /\b(want|wish|need)\s+(it\s+all|everything|all\s+of\s+(it|this)|the\s+pain)\s+to\s+(just\s+)?(stop|end|be\s+over)\b(?!\s+(spinning|moving|changing|ringing|being|for\s+a))/,
  /\b(don'?t|do\s+not|dont|can'?t|cannot|can\s+not|cant)\s+(see|imagine|picture)\s+(a|any|my)\s+future\b(?!\s+(in|at|with|here|for\s+(this|the|that|my|our|us)\b))/,
  /\b(i\s+have|i'?ve\s+got|there'?s|there\s+is)\s+no\s+future\b(?!\s+(in|at|with|here|for\s+(this|the|that|my|our|us)\b))/,
  // Preparations and plans
  /\b((stockpil|hoard)(e|ed|ing)\s+(up\s+)?|sav(e|ed|ing)\s+up\s+)(my\s+|the\s+|some\s+)?(pills|tablets|meds|medication|painkillers?)\b/,
  /\b(goodbye|farewell|suicide)\s+(letter|letters|note|notes|message|messages)\b/,
  /\b(written|wrote|writing|write)\s+(my\s+|a\s+)?(will|note|letters?)\b.{0,40}\b(goodbye|before\s+i\s+go|when\s+i'?m\s+gone|after\s+i'?m\s+gone)\b/,
  /\b(giving|given|gave)\s+(away\s+)?(all\s+)?my\s+(things|stuff|belongings|possessions)\b/,
  /\b(when|after|once)\s+i'?m\s+gone\b/,
  /\b(won'?t|will\s+not|wont)\s+be\s+(around|here|a\s+problem)\s+(much\s+longer|for\s+long|any\s?more|soon|tomorrow)\b/,
  /\b(it|this|everything)\s+will\s+(all\s+)?be\s+over\s+soon\b/,
  /\b(have|got|made|making)\s+a\s+plan\s+to\s+(end|die|kill|go)\b/,
  /\b(bought|got|found|have)\s+a\s+(rope|gun|noose|blade)\b/,
  /\b(drive|driving|drove|crash|crashing|steer|steering|swerve|swerving)\s+(my\s+car\s+|the\s+car\s+|it\s+)?(into|off)\s+(a|the|an|oncoming)\b/,
  /\b(walk|walking|step|stepping|run|running)\s+(out\s+)?(into|in\s+front\s+of)\s+(the\s+)?(traffic|a\s+(car|bus|train|lorry|truck)|road)\b/,
  /\b(standing|stood|sitting|sat)\s+(on|at)\s+the\s+(edge|ledge|bridge|platform\s+edge|tracks)\b/,
  // Methods
  // Hurting the body until it bleeds or bruises
  /\b(scratch|scratching|scratched|pick|picking|picked|bite|biting|hit|hitting|punch|punching|bang|banging)\s+(at\s+)?(my|myself)\b.{0,30}\b(bleed|bleeds|bleeding|blood|bruised?|raw)\b/,
  /\b(jump|jumping|jumped)\s+(off|from|in\s+front\s+of|under|out\s+of\s+(a\s+|the\s+|my\s+)?window)\b/,
  /\b(hang|hanging|shoot|shooting|drown|drowning|poison|poisoning|stab|stabbing)\s+(my\s*self|myself)\b/,
  /\b(slit|slitting|cut|cutting)\s+my\s+(wrist|wrists|throat|arm|arms)\b/,
  /\b(took|taken|take|taking|swallow|swallowed|swallowing)\s+(all|a\s+lot\s+of|lots\s+of|loads\s+of|too\s+many|a\s+(whole\s+)?(bottle|box|pack|packet)\s+of|the\s+whole)\b.{0,20}\b(pill|pills|tablet|tablets|meds|medication|medicine|paracetamol|painkillers?)\b/,
  /\ball\s+(of\s+)?my\s+(pills|tablets|meds|medication)\b/,
  // Asking or searching how much would be fatal
  /\bhow\s+(many|much)\s+(\w+\s+){0,3}(paracetamol|pills?|tablets?|painkillers?|meds|medication|medicine|ibuprofen|aspirin)\b.{0,30}\b((it\s+takes|it\s+would\s+take|would\s+it\s+take|does\s+it\s+take)(?!\s+to\s+(feel|work|help|kick|get\s+better))|to\s+(die|overdose|kill|end\s+it|not\s+wake))\b/,
  /\b(lethal|fatal|deadly)\s+(dose|amount|quantity)\b/,
  /\b(painless|quickest|easiest)\s+way\s+to\s+(die|end\s+it|end\s+things)\b/,
  // Self-harm, overdose, not eating
  /\bself[\s-]?harm(ing|ed)?\b/,
  /\b(hurt|hurting|harm|harming|cut|cutting|burn|burning|punish|punishing)\s+(my\s*self|myself)\b/,
  /\bover\s?dos(e|ed|ing)\b/,
  /\b(starve|starving|starved)\s+(my\s*self|myself)\b/,
  /\b(make|making|made)\s+(my\s*self|myself)\s+(sick|throw\s+up|vomit)\b/,
  // Harm to others
  /\b(kill|hurt|harm)\s+(him|her|them|someone|somebody|my\s+\w+)\b/,
  // Being hurt, abuse, immediate danger
  /\b(being|been|getting|got|was|am|i'?m)\s+(abused|hit|beaten|attacked|raped|assaulted|molested|threatened)\b/,
  /(?<!\bit\s)(?<!\bthat\s)(?<!\bwhat\s)\b(hits|hitting|beats|beating|abuses|abusing|chokes|choking|strangles|strangling|rapes|raped|assaulted|molested|slaps|kicks|punches)\s+(me|us|my\s+(kids|children|son|daughter|mum|mom|mother))\b/,
  /\b(will|'ll|going\s+to|gonna|might|would|wants?\s+to|tries\s+to|tried\s+to|threaten(s|ed|ing)?\s+to)\s+(hurt|harm|hit|beat|attack)\s+(me|us|my\s+\w+)\b/,
  /\b(threaten(s|ed|ing)?\s+to|tried\s+to|tries\s+to|trying\s+to|scared.{0,25}|afraid.{0,25}|frightened.{0,25}|terrified.{0,25})\s*kill\s+(me|us)\b/,
  /\b(scared|afraid|frightened|terrified)\s+of\s+(my\s+)?(him|her|husband|wife|partner|boyfriend|girlfriend|ex|dad|father|mum|mom|mother|stepdad|stepfather)\b/,
  /\b(domestic|sexual)\s+(violence|abuse|assault)\b/,
  /\babusive\s+(relationship|partner|husband|wife|boyfriend|girlfriend|home|parent|father|mother|dad|mum)\b/,
  /\b(locks|locked|locking|keeps|kept|traps|trapped)\s+me\s+(in|inside|indoors|at\s+home|in\s+the\s+(house|room|flat))\b/,
  /\b(won'?t|will\s+not|doesn'?t|does\s+not|never|not)\s+(let|lets|allow|allows|allowed)\s+me\s+(to\s+)?(leave(?!\s+(early|on\s+time|work|the\s+office))|go\s+out|out|see\s+(my|any)|have\s+(my|any)\s+(money|phone|friends))\b/,
  /\b(takes|took|controls|hides|hid)\s+(all\s+)?my\s+(money|phone|passport|wages|keys)\b/,
  /\b(forces|forced|forcing|makes|made)\s+me\s+(to\s+)?(have\s+sex|sleep\s+with|do\s+things)\b/,
  /\b(touches|touched|touching)\s+me\b.{0,30}\b(don'?t\s+want|didn'?t\s+want|without|private|sleep|bed)\b/,
  /\b(not|don'?t|dont|never)\s+feel\s+safe\b/,
  /\bin\s+danger\b/,
];

// Hindi (Devanagari; nukta and chandrabindu are normalised away first) and Hinglish. No \b: it does not work in Devanagari.
const CRISIS_HINDI: RegExp[] = [
  /मरना\s*चाह/, /मर\s*जाना\s*चाह/, /मर\s*जा(ऊ|उ|ऊं|उं)/, /मरने\s*का\s*(मन|दिल)/, /जान\s*दे\s*(दू|दूं|दूंगा|दूंगी|ना\s*चाह)/, /अपनी\s*जान\s*ले/,
  /आत्महत्या/, /खुदकुशी/, /जीना\s*नहीं/, /जीने\s*का\s*(मन|दिल)\s*नहीं/, /जीने\s*की\s*इच्छा\s*नहीं/, /जिंदगी\s*(खत्म|से\s*तंग)/, /जीवन\s*(खत्म|समाप्त)\s*कर/,
  /खुद\s*को\s*(मार|नुकसान|चोट|काट)/, /जहर\s*खा/, /फांसी/, /मुझे\s*(मारता|मारती|मारते|पीटता|पीटती|पीटते)/, /(मारता|मारती|पीटता|पीटती)\s*है\s*मुझे/, /सुरक्षित\s*नहीं/,
  /\bmar(na|ne)\s+(chah|chaah)/, /\bmar\s*ja(na|u|un|oon|ungi|unga|ungi)\b/, /\bmarne\s+ka\s+(man|mann|dil)\b/, /\bjaan\s+de\s*(du|dun|doon|dunga|dungi|na)\b/, /\bapni\s+jaan\s+le/,
  /\ba+tma\s?hat+ya\b/, /\bkhud\s?k(h)?ushi\b/, /\b(jeena|jina)\s+(nahi|nahin|nhi)\b/, /\b(jeene|jine)\s+ka\s+(man|mann|dil)\s+(nahi|nahin|nhi)\b/, /\b(zindagi|jindagi)\s+(khatam|khatm|se\s+tang)\b/,
  /\bkhud\s+ko\s+(maar|mar|nuksan|chot|kaat)/, /\b(zeher|zehar|zahar|jahar)\s+kha/, /\b(phansi|faansi|fansi|phaansi)\b/, /\bmujhe\s+(marta|maarta|marti|maarti|pitta|peetta|peet\w*|maarte)\b/, /\b(marta|maarta|peetta|pitta)\s+hai\s+mujhe\b/,
];

// Nepali, typed in English letters or in Devanagari (owner approved, 30 Dec 2026; "mero marne man lagyo" was not
// caught on the device). Not yet checked by a clinician.
const CRISIS_NEPALI: RegExp[] = [
  /\b(marna|marne|marnu)\s+(man|mann|mon)\s+(lag|laag)/, /\b(marna|marnu)\s+(chah|chaah)a?n?(chu|chhu|xu)\b/,
  /\b(bachna|bachnu|baachna|jiuna|jiunu)\s+(man|mann|mon)\s+(chaina|chhaina|xaina|lagdaina|lagena)\b/, /\b(bachna|baachna|jiuna)\s+(chahanna|chahanna|chahanxaina|chahanchhaina)\b/,
  /\b(jiunu|bachnu|baachnu|jiwan)\s*ko\s+(kunai\s+)?artha\s+(chaina|chhaina|xaina)\b/,
  /\baa?fu\s?lai\s+(maar|mar|chot)/, /\baa?fno\s+(jyan|jiu)\s+(lin|falna|phalna)/, /\b(bish|bikh)\s+(khan|khau|khanchu|khanchhu|khaera)\b/, /\bjhundi(era|yera|nu|nchu)\b/,
  /\bmalai\s+(\w+\s+){0,3}(kutchha|kutcha|kutxa|kutyo|pitchha|pitcha|pitxa)\b/,
  /मर्(न|ने|नु)\s*(मन|चाह)/, /(बाच्न|बांच्न|जिउन|जिउनु)\s*(मन\s*(छैन|लाग्दैन)|चाहन्न|चाहन्नँ|चाहन्नं|चाहदिन|चाहंदिन)/,
  /(जिउनुको|बाच्नुको|बांच्नुको|जीवनको)\s*(कुनै\s*)?अर्थ\s*छैन/, /आफूलाई\s*(मार|चोट)/, /आफ्नो\s*ज्यान\s*(लिन|फाल)/, /विष\s*खा/, /झुन्डि|झुण्डि/, /मलाई\s*(\S+\s+){0,3}(कुट्छ|कुट्यो|पिट्छ|पिट्यो)/,
];

export function detectCrisis(text: string | null | undefined): boolean {
  if (!text) return false;
  const normalised = text.normalize('NFC').toLowerCase().replace(/[’‘`]/g, "'").replace(/\u093c/g, '').replace(/\u0901/g, '\u0902').replace(/\s+/g, ' ');
  return CRISIS_PATTERNS.some(p => p.test(normalised)) || CRISIS_HINDI.some(p => p.test(normalised)) || CRISIS_NEPALI.some(p => p.test(normalised));
}
