<p align="center"><img src="assets/banner.svg" alt="A voice note for every parent, every Thursday. One row per student becomes a 20-second voice message in Levantine Arabic, checked in code before it's sent." width="100%"></p>

> **Demo · fictional school, fictional students.** Day 3 of my *7 Days · 7 Projects* challenge.

A teacher fills in one row per student: marks for the week and a short note. Every Thursday at 4 pm, each parent gets a voice note of about 20 seconds in Levantine Arabic. It starts with their name, says one good thing, one thing to work on and one small step for home, and ends with the teacher's name. Every script is checked in code before it becomes audio. A script that fails isn't sent: it goes back to the teacher with the reason.

A teacher with 30 students has no time to write 30 reports, and parents don't read long messages. They do listen to a voice note that starts with their child's name.

## What each parent hears

From the demo class, run #36. Every one of these reached Telegram as audio, with the text as the caption.

| Student · the teacher's note | The voice note |
|---|---|
| **Ahmad** · *improved a lot in maths (was 6 last month), reads slowly and stumbles aloud* | «مرحبا أم أحمد، أحمد تحسن كتير بالرياضيات وجاب 9 من 10 هالأسبوع. بس لاحظت إنه لسه بيتلعثم شوي لما يقرأ بصوت عالي. يا ريت تخليه يقرأ قصة قصيرة بالبيت كل يوم عشان تزيد ثقته بنفسه. مع تحيات مس رنا» |
| **Yousef** · *marks dropped, two homeworks missing, sits alone at break* | «مرحبا أم يوسف، لاحظت إنه علامات يوسف نزلت هالفترة ومشتت شوي بالحصة، وكمان صار يقعد لحاله بالفرصة وحابة نطمن عليه… إذا بتحبي بنحكي أكثر لنساعده.» No invented praise, no harsh word, and an invitation to talk. [Why it starts this way.](docs/adr/002-praise-comes-from-the-data.md) |
| **Jood** · *absent 3 days, missed the science test, retake on Sunday* | «مرحبا أم جود، جود جابت علامة 7 من 10 بالعربي وهاد إنجاز حلو. بس لاحظت إنها غابت 3 أيام وفاتها اختبار العلوم. يا ريت تراجعوا معها المادة بالبيت عشان تعيد الاختبار يوم الأحد وتكون مستعدة.» |
| **Nour** · *the teacher hasn't written her note yet* | **Not sent.** The row says «مسودة». Only rows marked «جاهز» go out. |
| A script with a mark the student didn't get | **Not sent.** Every number in the script has to be in the student's row. The row becomes «يحتاج مراجعة» with the reason. |

All six were sent. Each one is 15.8–21 seconds long, under the 35-second limit, and costs 160–240 ElevenLabs characters.

## The workflow

<img src="assets/workflow.png" alt="The workflow in n8n: two triggers (Send now and Every Thursday 16:00), Config, Read students, Pick ready students, Write script (AI), Check script, Script OK?, Speak (ElevenLabs), Check length, Short enough?, Send voice (Telegram), Mark sent, Update the sheet. Failed checks go to Mark for review, which also updates the sheet." width="100%">

The AI writes and speaks. **Code decides what goes out.** *Check script* runs before any audio is made, and *Check length* runs after. Both lead to *Mark for review*, so the teacher always sees what wasn't sent and why. The sheet is the only screen she needs.

## The decisions

Each one is a short file in [`docs/adr`](docs/adr), with the options I didn't take. The walkthrough video follows [this script](docs/video-script.md).

| # | Decision | In one line |
|---|---|---|
| [001](docs/adr/001-check-the-script-in-code.md) | **Check every script in code** before it becomes audio | Wrong name, invented mark, harsh word or too long: it isn't sent, and the teacher sees why. |
| [002](docs/adr/002-praise-comes-from-the-data.md) | **The good news comes from the data** | The model twice invented praise for a struggling student. Now code picks the best mark, or there's no praise. |
| [003](docs/adr/003-voice-elevenlabs.md) | **ElevenLabs for the voice**, length checked in code | The Levantine voices need a paid plan (402 on free). One setting swaps them in. |
| [004](docs/adr/004-telegram-audio-not-voice.md) | **Telegram audio, sent to me while testing** | `sendVoice` would put the bot token in the workflow. `demo_chat_id` keeps the demo away from real parents. |

## What the runs taught me

| Run | What happened | What changed |
|---|---|---|
| #23 | The number check rejected «9 من 10», because 10 isn't in the row | 10 is allowed: it's the scale |
| #23 | Praise the notes never mention, for Yousef and Jood | The praise has to be a fact from the notes or the best mark |
| #27 | Invented praise for Yousef again («ملتزم بالحضور اليومي») | Code picks the best mark, and only if it's 7+ ([ADR-002](docs/adr/002-praise-comes-from-the-data.md)) |
| #27 | `chat not found` on all six | Not a bug: I hadn't pressed Start in the bot. The sheet said «لم يُرسل» with Telegram's reason |
| #32 | `402` on the three Levantine voices | Free plan: built-in voice only ([ADR-003](docs/adr/003-voice-elevenlabs.md)) |
| #34 | 4 of 6 refused: ElevenLabs allows 2 requests at a time | One request every 1.5 s, with retries |
| #36 | All six sent, 15.8–21 s each | |

None of these sent a wrong message to a parent. Each failure ended in the sheet, with its reason.

## What it doesn't do

- **It doesn't know if the parent listened.** Telegram tells the bot nothing about that.
- **It doesn't answer parents.** Replies go to the bot, and the teacher handles them.
- **Code catches numbers and banned words, not every invented detail.** A sentence like «راجعوا معها كلمات الوحدة الجديدة» passes. That's why the text goes with the audio and is saved in the sheet.
- **Every parent has to start the bot once.** Telegram doesn't let a bot message someone first. That's the real setup cost.
- **The free ElevenLabs voice isn't a native Levantine speaker.** The words are Levantine, but the accent isn't fully.

## Run it yourself

1. In n8n, go to **Workflows → Import from File** and choose [`workflow.json`](workflow.json).
2. Import [`data/students.csv`](data/students.csv) into a new Google Sheet.
3. In **Config**, set `sheet_id`, `sheet_tab`, the teacher and the class. Put your own Telegram chat ID in `demo_chat_id`, so every note comes to you while testing.
4. Connect the credentials:
   - **Google Sheets**
   - **Telegram**: a bot from @BotFather. Press Start in it.
   - **Header Auth for ElevenLabs**: Name `xi-api-key`, Value your key.
   - **Write script (AI)**: choose n8n free credits, or your own Gemini key.
5. Click **Send now**. The notes arrive in about a minute, and the sheet updates. To send to parents, empty `demo_chat_id` and fill each row's `chat_id`. Then publish, and it runs every Thursday at 16:00.

This export contains no credentials, tokens or IDs, and [a check](scripts/check-clean.mjs) runs on every push.

## العربية

<div dir="rtl">

المعلمة بتعبّي سطر لكل طالب: علاماته هالأسبوع وملاحظة قصيرة. كل خميس الساعة 4، بيوصل لأهل كل طالب فويس حوالي 20 ثانية باللهجة. بيبلّش باسم ولي الأمر، بيحكي إشي حلو عمله الطالب، إشي يشتغل عليه، وخطوة صغيرة للبيت.

الذكاء الاصطناعي بيكتب الرسالة وبيحكيها، بس **الكود هو اللي بيقرر شو بيطلع**. أي رسالة فيها رقم مش موجود بعلامات الطالب، أو كلمة جارحة، أو أطول من اللازم، ما بتنبعت. بترجع للمعلمة بالشيت ومعها السبب.

وأهم إشي تعلمته: الموديل اخترع مديح لطالب متراجع مرتين، لأني طلبت منه يبلّش بإشي حلو. الحل ما كان إني أطلب منه بلطف ما يخترع. الحل إنو الكود صار يقرر إذا في إشي حلو حقيقي يتحكى أصلاً.

المشروع تجريبي على مدرسة وطلاب خياليين، وهو اليوم التالت من تحدي "7 أيام · 7 مشاريع".

</div>

---

<p align="center">Built by <a href="https://portfolio-mauve-seven-44.vercel.app/"><b>Tala Safadi</b></a>, AI Engineer · <a href="https://www.linkedin.com/in/talasfdi">LinkedIn</a><br>More systems: <a href="https://github.com/Sfditala/blind-cv-screener">Blind CV Screener</a> · <a href="https://github.com/Sfditala/review-to-kitchen-report">Review to Kitchen Report</a> · <a href="https://github.com/Sfditala/clinic-ai-receptionist">Clinic AI Receptionist</a></p>
