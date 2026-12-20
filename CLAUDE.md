# PeMA — Claude Code briefing

PeMA = PErsonalised Mindfulness Assistant: picks and adapts a short guided meditation to the user's current emotional state, with breathing pacing, audio, post-session mood tracking and journal notes.
Owner: द्रष्टा (Drasta), personally. PeMA is a personal project: never link it to any company or employer (owner's rule, 19 Nov 2026). UK English. Keep replies concise; put any owner action in a table: Action | Recommendation and reason | Importance and urgency.

## Non-negotiables
- Truth first: never invent facts, figures, sources, approvals, completion or capabilities. Mark unverified things as unverified.
- Never read, print, log or commit secrets. `.env.local` (no longer used since v2.12) holds the owner's old ANTHROPIC_API_KEY: do not open or echo it. Never type a real key into the app; only users do.
- Never handle passwords or bank details.
- Nothing is published, deployed, shared, purchased or deleted without the owner's explicit approval for that exact action.
- AI review is not legal, clinical or regulatory clearance; flag those for a qualified professional.

## History
- Built in Google AI Studio (Gemini). Exported 30 Oct 2026 → `../v1-aistudio-2026-10-30/` (original ZIP alongside, SHA-256 309f7a8f…31afb7). v1 node_modules was installed on Linux and won't run on the Mac.
- This folder = v2 (30 Oct 2026): Gemini replaced with Claude.
- Versioning: owner wants every iteration saved as a new dated version. Use git tags (e.g. `v2-claude-2026-10-30`) plus dated folders/ZIPs for major milestones.

## Stack
React 19 + Vite 6 + Tailwind 4 (src/), Express server (server.ts) only serves the app. Personalised sessions (v2.16, 17 Nov): the app posts {mode, query} to the PeMA relay (`relay/worker.ts`, Cloudflare Worker, `SESSION_RELAY` in `src/claudeService.ts`), which holds the owner's key as a secret and runs only the prompts in `src/library.ts` (Claude picks from a fixed library of lines recorded once in Drasta's voice, cached in Cloudflare KV; see relay/README.md); model claude-sonnet-5-5, tool_choice auto, fallbacks default. Users never enter a key. Single-file build for the Cloudflare dashboard: `npm run relay:build` -> `relay/dist/worker.js`. No accounts: session history is kept in the browser's localStorage on the user's device. On-device rule-based sessions are used when the relay is unreachable.
Run: `npm run dev` (port 3000) or double-click `Start PeMA.command`. The owner views it in the Claude app browser pane.
30 Oct: Claude sessions verified live (key fixed; tool_choice switched to auto because claude-sonnet-5-5 rejects forced tool choice).

## Known gaps before any deployment (owner says a lot of work is needed)
1. Done 30 Oct: git set up; tags `v2-claude-2026-10-30` (baseline) and `v2.1-private-2026-10-30` (no sign-in).
2. Done 30 Oct: local sign-in and Firebase removed (owner approved "private by design": no accounts, data on the device). Optional sync/accounts only later if users ask.
3. Done 30 Oct: crisis safety net. `src/safety.ts` (rule-based, shared by app and server, `npm test`), `CrisisSupport` screen with UK numbers, crisis text never sent to Claude, safety rules in both prompts. Owner to re-verify helpline numbers before each release; a clinical safety reviewer should check wording and phrase list.
4. Data protection: mood, journal and sleep notes per user = wellbeing data under UK GDPR. Needs a privacy notice, lawful basis/consent, retention, export/delete, and a DPIA. Owner sign-off required.
5. Done 30 Oct: Firebase files and package deleted with three owner confirmations.
6. Google/Microsoft sign-in: dropped for now under the private-by-design direction.
7. Code quality: partly done 30 Oct (cache renamed to sessionCache, tests added for safety). Still: code-split the bundle, package name "react-example", DISABLE_HMR comments.
10. Done 30 Oct: design pass v2.4 (palette via Tailwind theme overrides in src/index.css; v2.7 "Sunrise energy" palette chosen by owner: coral #ff6b4a, magenta #e8458b, gold #ffb547, plum text #2a1036, Fraunces display font, Enter submits check-in, [pause] cues stripped server-side, unmatched descriptions no longer default to Insight Meditation).
8. Hosting not chosen; any static host works now there is no server key.
9. Wellness claims: keep wording non-clinical; get a regulatory check that PeMA stays a wellness product and not a medical device before marketing.
11. Done 30 Oct (v2.8): Mental SPA signature practice (src/components/MentalSpa.tsx; step names from the "5 Steps of Mental SPA" video description, guidance wording approved by owner 30 Oct) and "Guided by द्रष्टा (Drasta)" library (src/content.ts, src/components/GuidedLibrary.tsx) using click-to-load youtube-nocookie embeds and local colour tiles, so nothing loads from YouTube until play. Footer credit: Built by द्रष्टा (Drasta). v2.18 (18 Nov): each Mental SPA step is narrated in Drasta's own voice (ElevenLabs Instant Voice Clone "Drasta" on the owner's account, model Eleven v4, files public/audio/spa-1..5.mp3, cached offline by sw.js; Voice/Muted switch remembered as pema.spaVoice). Name in the app is always द्रष्टा (Drasta), never Dr Asta.
12. Done 30 Oct (v2.10): 60-second reset (src/components/QuickReset.tsx, on-device, 4s in / 6s out x6); Mental SPA and reset count towards the streak via recordPractice (log.state optional); all forced capitals removed and labels in sentence case; wrapper uses overflow: clip to stop sideways scroll.

## v3.0 structure (18 Nov 2026)
Home = src/components/CheckIn.tsx (moods from src/moods.ts), Preparing.tsx while the relay works, SessionPlayer, SessionExit (one-tap end mood, closing), Journey.tsx (progress from src/progress.ts; tab label Journey), ShareButton.tsx (canvas card, APP_URL empty until hosted). No streak badge by design.

## v3.2 fixes (19 Dec 2026, from the end-to-end review)
- Session voice: one shared audio element and audio context (src/audioUnlock.ts), unlocked by the Begin tap, so phones play every line, not just the first. Steps move on by themselves (equal share of the session each, never mid-sentence); the closing plays near the end. Adapted sessions (same id) restart their voice at step 1.
- Offline sessions (src/offlineSessions.ts) use only the approved library lines; tested.
- Support (crisis) screen is the one screen allowed to scroll, so its buttons are reachable on small phones.
- Build adds a meta Content-Security-Policy (GitHub Pages ignores public/_headers); videos use youtube-nocookie; link-preview tags and sitemap added.
- Relay: system prompt cached, max_tokens 4096. Needs the owner to redeploy the relay (npm run relay:build, paste into Cloudflare).
- Support privately uses the owner's Ko-fi (https://ko-fi.com/drasta_uk), owner's choice 19 Dec (no Stripe for now).
- In-app privacy notice (src/components/PrivacyNotice.tsx, from Your data) and docs/DPIA-draft.md: both need a qualified review before promotion.
- Your data: Restore from file (src/backup.ts, tested). Delete-all also clears pema.* settings.
- Removed with owner approval (19 Dec): security_spec.md, metadata.json, src/prompts.ts; unused packages @anthropic-ai/sdk, dotenv.
- Practice matching and its evidence: docs/EVIDENCE.md. Owner rule (19 Dec): research evidence first; where thin, an established tradition (e.g. the Buddha, Ajahn Brahm, Eckhart Tolle, Baba Ramdev, Sadhguru, Sri Sri, Osho), labelled as tradition, never as a health claim.
- Voice for the whole session: quiet reminder lines (library REMINDER_IDS) fill longer silences; on-device sessions carry recorded clips found by id (src/voiceClips.ts lineClipId must match relay lineId; tested).
- Voice style (owner, 19-20 Dec: warm, soft, quiet, a friendly companion; short lines and long pauses, as Drasta guides in person; must sound like Drasta's own voice): VOICE_SETTINGS in relay/worker.ts are speed 0.88, stability 0.5, similarity 0.92 with speaker boost ("calm4": calm3 settings, re-recorded 20 Dec after the clone was retrained from three clips of the owner's own 30-minute guided meditation; slower speeds and lower similarity made the voice drift from the owner's). The unhurried feel comes from PAUSE_STRETCH (1.6) in SessionPlayer, not from slowing the speech. VOICE_STYLE is part of each clip id in both relay/worker.ts and src/voiceClips.ts; change both to re-record. The relay records two lines at a time and retries when ElevenLabs says wait.
- Voice starts by itself (owner, 19 Dec: no manual input from start to end): src/voicePlayer.ts plays lines through Web Audio (woken by the Begin tap; slightly quieter with the top end eased by 2 dB), falling back to the shared audio element; "Hear Drasta" shows only if both are refused.
- Daily reminder (19 Dec, owner approved): More > Daily reminder makes a repeating calendar event on the device (src/reminder.ts, src/components/ReminderPanel.tsx; share sheet on phones, file download elsewhere). No server and no notifications from PeMA; the time is kept as pema.reminderTime. The "Some thoughts, coming soon" card was removed: do not show unfinished features.
- Paid time with Drasta (20 Dec, owner: PeMA stays completely free; optional donations cover costs; income only from one-to-one half-hour sessions and mindfulness trainings): More > Sessions with Drasta (src/components/SessionsPanel.tsx, src/sessions.ts). SESSIONS (src/links.ts), owner 20 Dec (later the same day): no prices shown; first 10-minute taster free, and people email for prices for half-hour or one-hour sessions (the owner's earlier suggested £25 and £40 were removed at their request: do not show them); work events priced on request. Gentle, never pushy; enquiries open the person's own email app; wording says it is mindfulness practice, not therapy or medical care.
- Om chanting and the evidence audit (20 Dec, owner asked for Om in personal sessions, especially for fear): library group "Sound on the breath" (u01-u06, purpose p14) is used for anxious sessions after the long breath out, always with the humming (u04) and silent (u05) options; labelled "small studies + tradition" in docs/EVIDENCE.md, never as a health claim (do not say it stimulates the vagus nerve or treats fear). Every session says s08 "You can open your eyes or stop at any time." in step 1. EVIDENCE.md labels corrected from the audit (body scan, heavy and rested, cooling breath, enjoying the good). "Embrace" in the Mental SPA step names is left for the owner to decide.
- Deeper background voice and Om on its own (owner, 20 Dec, after hearing calm4: pace and softness good; wants it slightly deeper and quieter, guiding from the background): src/voicePlayer.ts plays each line 80 cents lower (about 4% slower), with a little low-end warmth, at level 0.65; no re-recording. Om chanting is a practice on its own (fear, or on request), never mixed with breathing exercises, breathPacing none; anxious sessions use long breath out and grounding. Owner wants the chanting to be their own Om chant from their YouTube video "OM chanting" (id hkJk7LDytE4) after a brief how-to: waiting for the audio file.
- Bottom menu (owner, 20 Dec: more lifelike, relatable icons and a floating glass, interactive feel): a frosted glass dock lifted off the bottom edge (.glass-dock in src/index.css); the current page is a raised glass tile and items spring on touch (off under reduced motion). Icons are filled Sunrise-colour pictures in src/components/NavIcons.tsx: lotus (Check-in), seated person (Practise), balanced stones (Journey), tiles (More). The first set (sunrise, path to a flag) was replaced the same day: the owner wanted them more meditation related and found Journey distracting; More was fine.
- Six changes (owner, 20 Dec): trainings are shown as "Mindfulness at work, conferences or team away day"; the tagline pill shows on Check-in, Practise and Journey, not on More; voice depth stays at DEEPEN_CENTS -80 with 2.5 dB warmth (a deeper -140 was tried and the owner asked to go back: do not deepen further); the 60-second reset has a voice guide (RESET_LINES in src/library.ts, recorded by the relay with every session, played by QuickReset at each breath in and out; silent if the clips cannot be fetched); in Send feedback a thumb opens the email app directly (no text box or Send button); Journey shows a small "N days in a row" under Recent only while the streak is running (streak() in src/progress.ts), never a missed-day message. This replaces the earlier "no streak badge" choice.
- Reset opening and More page (owner, 20 Dec): the 60-second reset opens with "Sit comfortably. We will do counted breathing." (6 seconds), then the voice counts every breath ("Breathe in, two, three, four", "Breathe out, two ... six", one clip per word, timed in QuickReset). On More, the list tightens (no detail lines, smaller rows on short screens) whenever the "Add PeMA to your home screen" card shows, so the menu never hides it.
- Tagline pill (owner, 20 Dec: it overlapped the page on phones): it now has its own row above the menu instead of floating, hidden on screens shorter than 640px; the page area no longer reserves padding for it. Practise shows one row of videos on screens shorter than 600px.
- Owner (19 Dec): fix everything without asking; ask first only for major safety issues or major/structural changes; keep colours, looks and design.

## Design rules from the owner (17 Nov 2026)
- No vertical scrolling: one page at a time. More content goes on another page via the bottom menu or a Next step, never below the fold. Sideways swipe rows are fine.
- Keep the Sunrise colours. Sentence case, no forced capitals. Name: द्रष्टा (Drasta).
- Header: "PeMA © 2026 · Built by द्रष्टा (Drasta)" on one line (PeMA not repeated). Footer: tagline only.

## Foundation (applies to all of Asta's apps; adopted 1 Nov 2026)
Tagline: "Your app. Your data. Your choice."

The 3 USPs, which are non-negotiable:
1. **We never see your data.** Everything stays on the user's device. No accounts, no tracking, no tracking ads, nothing to breach.
2. **You own everything.** Your app, your data. Export, delete or take it anywhere. Open-source code anyone can check.
3. **Fair by design.** Free core. Premium features at a fair price, always your choice. Optional pay-what-you-want support. No hidden charges or traps. Open costs page.

Build rules: **never ask users for an API key or any AI setup** (rule from Asta, 17 Nov 2026, replaces "bring your own key"; AI features must work with no setup, using on-device logic or the app's own server-side key with no logging); local-first storage; no analytics, trackers, ad networks or data-leaking third-party scripts; never log prompts or user content; always offer export and delete-all; never commit secrets (scan history before any push); made-up sample data only; MIT licence unless Asta says otherwise; truthful privacy claims ("we never see or store your data" if text goes to an AI provider). No adverts. A support button uses "Support privately", not "Donate" or "Support anonymously" (owner approved 19 Nov 2026), with the copy "Built by one. Funded by many." and "Your name is never shown publicly. Payments are handled securely by [provider]; we never see your card details." UK English. If a request conflicts with this foundation, say so and suggest a compliant alternative.
