# PeMA: data protection impact assessment (DRAFT, 19 December 2026)

Status: **draft for the owner and a qualified data protection adviser.** Written by Claude from the code at v3.2. It is not legal advice and has not been reviewed by a professional.

## 1. What PeMA does
A free web app for 5-minute guided mindfulness sessions. No accounts. Run personally by द्रष्टा (Drasta).

## 2. Data and where it goes

| Data | Where it is kept | Who else receives it | Notes |
|---|---|---|---|
| Session history: date, practice, chosen feeling, end feeling, thumbs up/down, journal note | The user's browser (`localStorage`) only | Nobody | Export, restore and delete-all in Your data |
| Chosen feeling and free text typed at check-in or mid-session | Not stored | PeMA relay (Cloudflare Worker) → Anthropic API, to choose library lines | Relay code does not log content; Cloudflare request logs are off per `relay/README.md` (unverified live). Anthropic retention: under its commercial terms (to verify). |
| Text that matches crisis patterns (`src/safety.ts`) | Not stored | Nobody (blocked on device and again in the relay) | Support contacts shown instead |
| Sit together (group sits, added 29 Dec 2026): random id, time last heard from, one emoji | `pema-circle` Cloudflare Worker, D1 database, kept in the EU, wiped within an hour of the sit ending; request logs off | Cloudflare; YouTube plays the video. Other people see totals only | No names, avatars, words or IP addresses stored. Online Safety Act position not checked by a lawyer |
| IP address | Not stored by PeMA | Cloudflare (rate limit), GitHub Pages (hosting), YouTube (only when a video is played) | Standard hosting logs of those providers |
| Feedback email, Ko-fi support | The user's email app; Ko-fi | Owner | Only if the user chooses |

## 3. Is it special category data?
Free text about how someone feels may reveal health information. Treat check-in text as **possibly special category data (health)**. Questions for the adviser:
1. Lawful basis for sending check-in text to Anthropic (likely consent, Article 6(1)(a) with Article 9(2)(a) explicit consent?). Would a one-time "I understand my words go to an AI provider" agreement before the first personalised session be needed?
2. Is Anthropic a processor for this use, and are its terms enough as the Article 28 contract?
3. International transfer to the US: which transfer mechanism applies?
4. Is a DPIA mandatory here, or good practice?
5. Minimum age, if any.
6. Sit together: is the random id with a time and an emoji personal data, and is legitimate interests or consent the right basis?

## 4. Risks and controls

| Risk | Likelihood | Impact | Controls in place | Possible extra controls |
|---|---|---|---|---|
| Sensitive text sent to the AI provider | Medium | Medium | Optional feature; crisis text never sent; notice asks users not to type names; nothing stored by PeMA | Explicit agreement before first use |
| Device loss exposes history | Low | Medium | Data only on the device; delete-all | Optional passcode (not planned) |
| Someone abuses the relay (cost) | Medium | Low for users | Origin check, rate limit, size caps; spend limit on the key (owner to confirm) | Daily cap per visitor |
| Harmful or clinical-sounding advice | Low | High | Every spoken line pre-approved; offline sessions use the same lines; no health claims | Clinical review of wording and crisis phrases |
| Wrong helpline numbers | Low | High | Numbers in one file with tests | Owner re-checks before each release |

## 5. Sign-off
- [ ] Owner reviewed
- [ ] Qualified adviser reviewed
- [ ] Privacy notice (`src/components/PrivacyNotice.tsx`) updated after review
