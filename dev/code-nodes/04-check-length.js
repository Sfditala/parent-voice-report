// After the audio is made: MiniMax reports its length. Longer than max_seconds → not sent.
const cfg = $('Config').first().json;
const scripts = $('Check script').all().filter((s) => s.json.ok);

return $input.all().map((item, i) => {
  const s = scripts[i].json;
  const seconds = Math.round((Number(item.json.audioLength) || 0) / 100) / 10;
  const to = cfg.demo_chat_id || s.chat_id;
  const problems = [];
  if (!(seconds > 0 && seconds <= cfg.max_seconds)) problems.push(`audio is ${seconds}s (max ${cfg.max_seconds}s)`);
  if (!to) problems.push('no chat_id for this parent');
  return { json: { ...s, seconds, characters: item.json.usageCharacters ?? s.script.length,
    to, ok: problems.length === 0, problems: problems.join('; ') },
    binary: item.binary };
});
