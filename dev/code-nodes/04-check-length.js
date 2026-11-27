// After the audio is made. ElevenLabs returns MP3 at 128 kbps, so length = bytes × 8 / 128000.
// Longer than max_seconds → not sent.
const cfg = $('Config').first().json;
const scripts = $('Check script').all().filter((s) => s.json.ok);

return $input.all().map((item, i) => {
  const s = scripts[i].json;
  const bin = item.binary?.data || {};
  const bytes = Number(bin.bytes) || (parseFloat(bin.fileSize) || 0) * (/mb/i.test(bin.fileSize) ? 1e6 : 1e3);
  const seconds = Math.round((bytes * 8 / 128000) * 10) / 10;
  const to = cfg.demo_chat_id || s.chat_id;
  const problems = [];
  if (item.json.error) problems.push(`ElevenLabs: ${String(item.json.error.message || item.json.error).slice(0, 160)}`);
  else if (!(seconds > 0 && seconds <= cfg.max_seconds)) problems.push(`audio is ${seconds}s (max ${cfg.max_seconds}s)`);
  if (!to) problems.push('no chat_id for this parent');
  return { json: { ...s, seconds, characters: s.script.length,
    to, ok: problems.length === 0, problems: problems.join('; ') },
    binary: item.binary };
});
