// The row in the sheet after Telegram answered. A Telegram error is written to the sheet, not hidden.
const sent = $('Check length').all().filter((s) => s.json.ok);
const now = $now.toFormat('yyyy-MM-dd HH:mm');
return $input.all().map((item, i) => {
  const s = sent[i].json;
  const err = item.json.error ? String(item.json.error.message || item.json.error) : '';
  return { json: { student: s.student, status: err ? 'لم يُرسل' : 'أُرسل', sent_at: err ? '' : now, script: s.script,
    seconds: s.seconds, characters: s.characters, check: err ? `Telegram: ${err}` : 'ok' } };
});
