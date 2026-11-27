# ADR-001: Check every script in code before it becomes a voice note

- **Status:** Accepted
- **Date:** 2026-11-26

## Context
The message goes to a parent, about their child, in the teacher's name. Once a voice note is sent it can't be taken back, and a parent won't read a transcript to catch a mistake. The model writes good Levantine Arabic, but in testing it also wrote things the teacher never said.

## Options
- **(a) Trust the prompt.** Tell the model the rules and send what it writes.
- **(b) The teacher approves every message** before it goes out. Safe, but 30 approvals a week is the job the system was meant to remove.
- **(c) Code checks each script, and only what passes is sent.** Anything that fails goes back to the teacher with the reason.

## Decision
**(c).** The *Check script* node rejects a script when:
- it doesn't start with «مرحبا» + the parent's name from the sheet;
- it's longer than `max_words` (55);
- it uses a word from the banned list (كسول، فاشل، سيء، ضعيف، مشكلة، غبي);
- it contains a number that isn't in that student's row. Writing «جاب 8» about a student with 6 is caught here. 10 is allowed, because it's the scale («9 من 10»).
- it has Latin letters, which the voice would spell out.

After the audio is made, *Check length* rejects anything longer than `max_seconds` (35).

A rejected script isn't sent. Its row becomes **«يحتاج مراجعة»**, with the reason in the `check` column. The teacher fixes the note and sets the row back to **«جاهز»**.

## Consequences
- ✅ The mistakes that matter most never reach a parent: invented marks, harsh words, the wrong name.
- ✅ The teacher sees *why* a message wasn't sent, in the same sheet she already uses.
- ⚠️ Code can't judge meaning. An invented detail without a number («الإملاء بالإنجليزي») passes. That's why the script is also sent as the caption and saved in the sheet, so it can be read.
- ⚠️ The banned list is short on purpose. Kindness is mostly in the prompt, and the list only catches the obvious failures.
