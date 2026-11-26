// Only rows the teacher marked «جاهز» go out. Builds the script request for each one.
const cfg = $('Config').first().json;
const clean = (v) => String(v ?? '').trim();

const ready = $input.all().map((r) => r.json).filter((r) => clean(r.status) === 'جاهز' && clean(r.student));

const system = `You write a short voice message from a primary-school teacher to a parent. It will be read aloud by a text-to-speech voice.
Language: spoken Levantine Arabic (Palestinian/Jordanian), warm and natural, the way a teacher talks to a parent on the phone. Not Modern Standard Arabic.
Rules:
- Start exactly with: «مرحبا PARENT،» using the parent name given.
- Then three parts, one or two sentences each, in this order:
  1. One specific good thing about the student this week: a fact from the teacher's notes, or the «best mark» given in the data. Never invent attendance, participation, behaviour or effort that the notes don't mention. If the notes hold nothing good and «best mark» is «none», skip this part: go straight to part 2 after the greeting.
  2. One thing to work on, said kindly. Never use: كسول، فاشل، سيء، ضعيف، مشكلة، غبي. Never compare with other students, never name another student.
  3. One small, concrete thing the family can do at home this week.
- If the notes mention something worrying (sitting alone, a big drop), mention it gently and invite the parent to talk to the teacher. Don't diagnose.
- End exactly with: «مع تحيات TEACHER».
- Use only facts from the data. Write any mark as digits exactly as given (e.g. 9 من 10). Don't invent marks, dates or events.
- At most MAX words in total. No emojis, no symbols, no lists, no English words.
Return JSON: {"script": string}`;

return ready.map((r) => {
  const marks = Object.entries(cfg.subjects).map(([k, name]) => `${name}: ${clean(r[k]) || '-'} من 10`).join('، ');
  const prompt = system.replace('PARENT', clean(r.parent_name)).replace('TEACHER', cfg.teacher).replace('MAX', cfg.max_words);
  // The best mark is picked in code, and only offered as praise when it's 7 or more
  const best = Object.entries(cfg.subjects).map(([k, name]) => [name, Number(clean(r[k]))]).filter(([, v]) => v >= 7).sort((a, b) => b[1] - a[1])[0];
  const user = `Student: ${clean(r.student)}\nParent: ${clean(r.parent_name)}\nClass: ${cfg.class_name}\nThis week's marks: ${marks}\nBest mark: ${best ? `${best[0]} ${best[1]} من 10` : 'none'}\nTeacher's notes: ${clean(r.teacher_note)}`;
  return { json: { student: clean(r.student), parent_name: clean(r.parent_name), chat_id: clean(r.chat_id),
    marks: Object.fromEntries(Object.keys(cfg.subjects).map((k) => [k, clean(r[k])])), teacher_note: clean(r.teacher_note),
    script_body: { messages: [{ role: 'system', content: prompt }, { role: 'user', content: user }] } } };
});
