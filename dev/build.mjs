// Assembles ../workflow.json from the Code-node sources in ./code-nodes.
// Edit the .js files, then run:  node dev/build.mjs
// If dev/local.json (git-ignored) exists, it also writes ../workflow.local.json with my own
// sheet ID, chat ID and credential IDs for import. The committed workflow.json keeps placeholders.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const code = (f) => readFileSync(join(here, 'code-nodes', f), 'utf8');
const id = (name) => { const h = createHash('sha1').update('d3:' + name).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`; };
const localPath = join(here, 'local.json');
const local = existsSync(localPath) ? JSON.parse(readFileSync(localPath, 'utf8')) : null;

const nodes = [];
const add = (name, type, typeVersion, [col, row], parameters, extra = {}) =>
  nodes.push({ id: id(name), name, type, typeVersion, position: [col * 224, row * 220], parameters, ...extra });
const codeNode = (name, file, pos) => add(name, 'n8n-nodes-base.code', 2, pos, { jsCode: code(file) });
const cfg = (k) => `={{ $('Config').first().json.${k} }}`;
const retry = { retryOnFail: true, maxTries: 3, waitBetweenTries: 5000 };
const isTrue = (name) => ({ conditions: {
  options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 },
  conditions: [{ id: id(name + ':ok'), leftValue: '={{ $json.ok }}', rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }],
  combinator: 'and' }, options: {} });
const sheet = { documentId: { __rl: true, mode: 'id', value: cfg('sheet_id') }, sheetName: { __rl: true, mode: 'name', value: cfg('sheet_tab') } };
const sheetsCred = { googleSheetsOAuth2Api: { name: 'Google Sheets account' } };
const cols = ['student', 'status', 'sent_at', 'script', 'seconds', 'characters', 'check'];

add('Note · Setup', 'n8n-nodes-base.stickyNote', 1, [-1, -2.4], {
  width: 540, height: 340, color: 4,
  content: [
    '## ⚙️ Before the first run · قبل أول تشغيل',
    '1. **Config** ← `sheet_id`, the teacher, the class, and `demo_chat_id` (your own Telegram chat ID while testing)',
    '2. **Read students** + **Update the sheet** ← Google Sheets OAuth2',
    '3. **Send voice** ← Telegram API (a bot from @BotFather). Press Start in the bot first.',
    '4. **Write script (AI)** ← on n8n Cloud pick **n8n free credits**',
    '5. **Speak (ElevenLabs)** ← Header Auth credential: Name `xi-api-key`, Value = your ElevenLabs key',
    '',
    'Only rows marked **جاهز** are sent. A message that fails a check is not sent: its row says **يحتاج مراجعة** and why.',
  ].join('\n'),
});
add('Send now', 'n8n-nodes-base.manualTrigger', 1, [0, 0], {});
add('Every Thursday 16:00', 'n8n-nodes-base.scheduleTrigger', 1.2, [0, 1], {
  rule: { interval: [{ field: 'weeks', weeksInterval: 1, triggerAtDay: [4], triggerAtHour: 16, triggerAtMinute: 0 }] } });
codeNode('Config', '01-config.js', [1, 0.5]);
add('Read students', 'n8n-nodes-base.googleSheets', 4.5, [2, 0.5], { operation: 'read', ...sheet, options: {} }, { credentials: sheetsCred });
codeNode('Pick ready students', '02-pick-ready.js', [3, 0.5]);
add('Write script (AI)', '@n8n/n8n-nodes-langchain.googleGemini', 1.2, [4, 0.5], {
  resource: 'text', operation: 'message', modelId: { __rl: true, mode: 'id', value: 'models/gemini-3-flash-preview' },
  messages: { values: [{ role: 'user', content: '={{ $json.script_body.messages[1].content }}' }] }, simplify: true, jsonOutput: true,
  options: { systemMessage: '={{ $json.script_body.messages[0].content }}', maxOutputTokens: 4000, temperature: 0.4, thinkingBudget: 0 },
}, { credentials: { googlePalmApi: { name: 'Gateway credits' } }, ...retry });
codeNode('Check script', '03-check-script.js', [5, 0.5]);
add('Script OK?', 'n8n-nodes-base.if', 2.2, [6, 0.5], isTrue('Script OK?'));
add('Speak (ElevenLabs)', 'n8n-nodes-base.httpRequest', 4.2, [7, 0], {
  method: 'POST', url: "={{ 'https://api.elevenlabs.io/v1/text-to-speech/' + $('Config').first().json.voice_id + '?output_format=mp3_44100_128' }}",
  authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendBody: true, specifyBody: 'json',
  jsonBody: "={{ JSON.stringify({ text: $json.script, model_id: $('Config').first().json.voice_model, language_code: 'ar' }) }}",
  // Free plan: at most 2 requests at a time, so one every 1.5 s
  options: { response: { response: { responseFormat: 'file' } }, timeout: 60000, batching: { batch: { batchSize: 1, batchInterval: 1500 } } },
}, { credentials: { httpHeaderAuth: { name: 'ElevenLabs (Header Auth: xi-api-key)' } }, onError: 'continueRegularOutput', retryOnFail: true, maxTries: 3, waitBetweenTries: 3000 });
codeNode('Check length', '04-check-length.js', [8, 0]);
add('Short enough?', 'n8n-nodes-base.if', 2.2, [9, 0], isTrue('Short enough?'));
add('Send voice (Telegram)', 'n8n-nodes-base.telegram', 1.2, [10, -0.5], {
  resource: 'message', operation: 'sendAudio', chatId: '={{ $json.to }}', binaryData: true, binaryPropertyName: 'data',
  additionalFields: { caption: '={{ $json.script }}', title: "={{ 'تقرير ' + $json.student + ' الأسبوعي' }}",
    performer: "={{ $('Config').first().json.teacher + ' · ' + $('Config').first().json.class_name }}",
    fileName: "={{ $json.student + '.mp3' }}", duration: '={{ Math.round($json.seconds) }}' },
}, { credentials: { telegramApi: { name: 'Telegram bot' } }, onError: 'continueRegularOutput' });
codeNode('Mark sent', '05-mark-sent.js', [11, -0.5]);
codeNode('Mark for review', '06-mark-review.js', [11, 1]);
add('Update the sheet', 'n8n-nodes-base.googleSheets', 4.5, [12, 0.25], {
  operation: 'update', ...sheet,
  columns: { mappingMode: 'defineBelow', matchingColumns: ['student'], value: Object.fromEntries(cols.map((c) => [c, `={{ $json.${c} }}`])),
    schema: cols.map((c) => ({ id: c, displayName: c, required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true })) },
  options: { cellFormat: 'RAW' },
}, { credentials: sheetsCred });

const connections = {};
const link = (from, to, out = 0) => {
  connections[from] ??= { main: [] };
  while (connections[from].main.length <= out) connections[from].main.push([]);
  connections[from].main[out].push({ node: to, type: 'main', index: 0 });
};
[['Send now', 'Config'], ['Every Thursday 16:00', 'Config'], ['Config', 'Read students'], ['Read students', 'Pick ready students'],
  ['Pick ready students', 'Write script (AI)'], ['Write script (AI)', 'Check script'], ['Check script', 'Script OK?'],
  ['Speak (ElevenLabs)', 'Check length'], ['Check length', 'Short enough?'], ['Send voice (Telegram)', 'Mark sent'],
  ['Mark sent', 'Update the sheet'], ['Mark for review', 'Update the sheet']].forEach(([a, b]) => link(a, b));
link('Script OK?', 'Speak (ElevenLabs)', 0); link('Script OK?', 'Mark for review', 1);
link('Short enough?', 'Send voice (Telegram)', 0); link('Short enough?', 'Mark for review', 1);

const wf = { name: 'D3 · parent-voice-report', nodes, connections, settings: { executionOrder: 'v1' }, pinData: {} };
writeFileSync(join(here, '..', 'workflow.json'), JSON.stringify(wf, null, 2) + '\n');
console.log(`workflow.json: ${nodes.length} nodes`);

if (local) {
  const mine = JSON.parse(JSON.stringify(wf));
  for (const n of mine.nodes) {
    if (n.name === 'Config') n.parameters.jsCode = n.parameters.jsCode
      .replace("'YOUR_GOOGLE_SHEET_ID'", JSON.stringify(local.sheet_id))
      .replace("'YOUR_TELEGRAM_CHAT_ID'", JSON.stringify(local.demo_chat_id || ''));
    for (const [type, c] of Object.entries(n.credentials || {})) if (local.credentials?.[type]) n.credentials[type] = local.credentials[type];
  }
  writeFileSync(join(here, '..', 'workflow.local.json'), JSON.stringify(mine, null, 2) + '\n');
  console.log('workflow.local.json: with my IDs (git-ignored)');
}
