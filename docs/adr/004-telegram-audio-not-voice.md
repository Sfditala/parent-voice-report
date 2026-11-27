# ADR-004: Send the audio through the Telegram node, and send it to me while testing

- **Status:** Accepted
- **Date:** 2026-11-26

## Context
The plan said Telegram `sendVoice`, which shows up as a voice bubble, like a voice note from a person. n8n's Telegram node has no `sendVoice`. It has `sendAudio`, which shows a small player with a title.

## Options
- **(a) HTTP Request to `sendVoice`.** The right bubble, but Telegram puts the bot token in the URL (`/bot<token>/sendVoice`). It would sit in plain text inside the workflow, and in every export of it.
- **(b) The Telegram node, `sendAudio`.** The token stays inside an n8n credential.

## Decision
**(b).** Each note is sent with the title «تقرير أحمد الأسبوعي», the teacher and class as the performer, and the script as the caption, so a parent who can't play audio right now can read it.

While testing, `demo_chat_id` in *Config* sends **every** note to my own chat, whatever the sheet says. A demo can't reach a real parent by mistake. Empty it, and each row's `chat_id` is used.

A Telegram error doesn't stop the run. The row says **«لم يُرسل»** with Telegram's message. That's how the first real run showed `chat not found`: I hadn't pressed Start in the bot yet.

## Consequences
- ✅ No secret in the workflow file. The public `workflow.json` passes the clean check.
- ⚠️ It looks like a music file, not a voice note. It still plays in one tap.
- ⚠️ Telegram only lets a bot message someone who started a chat with it first. Every parent has to open the bot once and press Start, and their `chat_id` goes in the sheet. That's the real setup cost of this project.
