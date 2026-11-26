// The script is checked in code before any audio is made. A script that fails is NOT sent:
// the row is marked «يحتاج مراجعة» with the reason, and the teacher fixes it.
const cfg = $('Config').first().json;
const reqs = $('Pick ready students').all();
const BANNED = ['كسول', 'فاشل', 'سيء', 'سيئ', 'ضعيف', 'مشكلة', 'غبي'];

const answerText = (j) => {
  const parts = j.content?.parts || j.candidates?.[0]?.content?.parts;
  let t = Array.isArray(parts) ? parts.filter((p) => !p.thought && typeof p.text === 'string').map((p) => p.text).join('') : (j.text ?? j.content ?? '');
  return String(t).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
};
const toLatinDigits = (s) => s.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

return $input.all().map((item, i) => {
  const r = reqs[i].json;
  const problems = [];
  let script = '';
  try { script = String(JSON.parse(answerText(item.json)).script || '').trim(); } catch (e) { problems.push('the model returned no script'); }
  script = toLatinDigits(script).replace(/\s+/g, ' ');

  const words = script ? script.split(' ').length : 0;
  if (script && !script.startsWith(`مرحبا ${r.parent_name}`)) problems.push(`doesn't start with «مرحبا ${r.parent_name}»`);
  if (words > cfg.max_words) problems.push(`${words} words (max ${cfg.max_words})`);
  for (const w of BANNED) if (script.includes(w)) problems.push(`uses «${w}»`);
  // Every number in the script must come from this student's row: no invented marks
  const known = new Set(['10', ...((Object.values(r.marks).join(' ') + ' ' + r.teacher_note).match(/\d+/g) || [])]); // 10 = the scale («9 من 10»)
  for (const n of script.match(/\d+/g) || []) if (!known.has(n)) problems.push(`number ${n} isn't in the data`);
  if (/[a-z]/i.test(script)) problems.push('contains Latin letters');

  return { json: { student: r.student, parent_name: r.parent_name, chat_id: r.chat_id, script, words,
    ok: problems.length === 0, problems: problems.join('; ') } };
});
