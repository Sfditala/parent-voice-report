# ADR-003: ElevenLabs for the voice, with the length checked in code

- **Status:** Accepted (replaces MiniMax on n8n's free credits)
- **Date:** 2026-11-27

## Context
The voice is the product. A parent will forgive a plain sentence, but not a voice that sounds like a robot reading their child's name. The plan said ElevenLabs. The first build used MiniMax instead, because it runs on n8n's free AI credits with no key.

## Options
- **(a) MiniMax** (`Arabic_CalmWoman`) on n8n's free credits. No key, Arabic supported, 17–23 seconds per message in testing.
- **(b) ElevenLabs, with a Levantine voice from the Voice Library.** I picked three: Haneen (calm, middle-aged, sounds like a teacher), Lina (Jordanian) and Mimi (Lebanese).
- **(c) ElevenLabs, with a built-in voice.** Sarah, on `eleven_multilingual_v2`.

## What happened
(b) was the plan. All three were refused:

> `402 · Free users cannot use library voices via the API. Please upgrade your subscription to use this voice.`

The built-in voice worked on the same key: 150 characters gave 17 seconds of audio.

## Decision
**(c) on the free plan, (b) on a paid one.** It's a single setting: `voice_id` in *Config*. The Levantine voice IDs are written there, ready to swap in.

The call is an HTTP Request with a Header Auth credential (`xi-api-key`), not the community ElevenLabs node, so the workflow imports on any n8n without installing a package.

ElevenLabs doesn't report the audio length, so *Check length* works it out from the file: `bytes × 8 / 128000` (MP3 at 128 kbps). Over 35 seconds, the message isn't sent.

## Consequences
- ✅ One setting moves to a native Levantine voice when there's a budget.
- ✅ If ElevenLabs fails (no credits, wrong key, a voice the plan doesn't allow), the row goes to review with ElevenLabs's own error, instead of the run stopping halfway. That's how the 402 above showed up.
- ⚠️ On the free plan the voice isn't a native Levantine speaker. The words are Levantine; the accent isn't fully.
- ⚠️ Cost: each message is about 150–240 characters, so a class of 30 is about 6,000 characters a week, around 25,000 a month. The free plan's 10,000 a month covers less than two weeks, so a real class needs a paid plan anyway. That plan also unlocks the Levantine voices.
- ⚠️ The free plan allows **2 requests at a time**. In run #34 n8n sent all six at once: 2 voice notes went out and 4 rows came back as «يحتاج مراجعة» with the reason. Now the node sends one every 1.5 seconds and retries up to 3 times. Six students take about 10 seconds longer.
- ⚠️ Setup cost I didn't expect: the first credential sent no key at all (`401 · Neither authorization header nor xi-api-key received`). The header name has to be exactly `xi-api-key`.
