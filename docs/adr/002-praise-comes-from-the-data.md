# ADR-002: The good news comes from the data, not from the model

- **Status:** Accepted
- **Date:** 2026-11-26

## Context
Every message opens with something good about the child, so a hard message doesn't land cold. The first prompt said: *"one specific good thing, from the notes or the marks."*

Yousef's row has low marks (4, 5, 5, 4) and notes about missed homework and sitting alone at break. With nothing good to quote, the model made something up:

| Run | What the model told Yousef's mother |
|---|---|
| #23 | «يوسف لسا مشاركته بالحصة لطيفة وبنحب وجوده معنا» |
| #27 | «يوسف لسه ملتزم بالحضور اليومي للمدرسة» |

Neither is in the teacher's notes. A stricter prompt in between didn't stop it. The model was doing what it was asked: open with something good.

## Options
- **(a) A stricter prompt.** Already tried, and it still invented.
- **(b) Drop the good-news part.** Then every message for a strong student reads colder too.
- **(c) Let code decide whether there is good news.** Code picks the student's best mark and offers it only if it's 7 or more. With no good note and no mark of 7+, the model is told to skip the praise and start with the point to work on.

## Decision
**(c).** *Pick ready students* computes `Best mark` (for example «العربي 7 من 10», or `none`) and passes it to the model with the marks and the notes.

In run #29, Yousef's message started like this, with nothing invented:
> «مرحبا أم يوسف، لاحظت إنه علامات يوسف نزلت هالشهر ومشتت شوي بالحصة، وكمان صار يقعد لحاله بالفرصة وحابة نطمن عليه.»

## Consequences
- ✅ Praise that isn't true doesn't reach a parent. For a parent of a struggling child, invented praise is worse than none: it hides the reason the teacher is getting in touch.
- ✅ The number in the praise is also caught by the check in ADR-001.
- ⚠️ A struggling student gets no opening compliment. The message stays kind through its wording and its invitation to talk, not through praise.
- ⚠️ "7 or more" is a teacher's judgment, not a rule of nature. It's one number in the code.
