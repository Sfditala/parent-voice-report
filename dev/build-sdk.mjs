// Writes dev/out/workflow-sdk.js: n8n Workflow SDK code with the Code-node sources inlined.
// Used to create the workflow in n8n through MCP.   node dev/build-sdk.mjs [--local]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const code = (f) => readFileSync(join(here, 'code-nodes', f), 'utf8');
const J = JSON.stringify;
const local = process.argv.includes('--local') && existsSync(join(here, 'local.json')) ? JSON.parse(readFileSync(join(here, 'local.json'), 'utf8')) : null;
let config = code('01-config.js');
if (local) config = config.replace("'YOUR_GOOGLE_SHEET_ID'", J(local.sheet_id)).replace("'YOUR_TELEGRAM_CHAT_ID'", J(local.demo_chat_id || 'YOUR_TELEGRAM_CHAT_ID'));
const cred = (type, name) => (local?.credentials?.[type] ? `{ ${type}: { id: ${J(local.credentials[type].id)}, name: ${J(local.credentials[type].name)} } }` : `{ ${type}: newCredential(${J(name)}) }`);
const codeNode = (v, name, src) => `const ${v} = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: ${J(name)}, parameters: { jsCode: ${J(src)} } } });`;
const cols = ['student', 'status', 'sent_at', 'script', 'seconds', 'characters', 'check'];

const sdk = `import { workflow, node, trigger, ifElse, newCredential, expr } from '@n8n/workflow-sdk';

const manual = trigger({ type: 'n8n-nodes-base.manualTrigger', version: 1, config: { name: 'Send now' } });
const weekly = trigger({ type: 'n8n-nodes-base.scheduleTrigger', version: 1.2, config: { name: 'Every Thursday 16:00', parameters: {
  rule: { interval: [{ field: 'weeks', weeksInterval: 1, triggerAtDay: [4], triggerAtHour: 16, triggerAtMinute: 0 }] } } } });
${codeNode('config', 'Config', config)}
const read = node({ type: 'n8n-nodes-base.googleSheets', version: 4.5, config: { name: 'Read students', parameters: {
  operation: 'read', documentId: { __rl: true, mode: 'id', value: expr("{{ $('Config').first().json.sheet_id }}") },
  sheetName: { __rl: true, mode: 'name', value: expr("{{ $('Config').first().json.sheet_tab }}") }, options: {} },
  credentials: ${cred('googleSheetsOAuth2Api', 'Google Sheets')} } });
${codeNode('pick', 'Pick ready students', code('02-pick-ready.js'))}
const write = node({ type: '@n8n/n8n-nodes-langchain.googleGemini', version: 1.2, config: { name: 'Write script (AI)', retryOnFail: true, maxTries: 3, waitBetweenTries: 5000,
  parameters: { resource: 'text', operation: 'message', modelId: { __rl: true, mode: 'id', value: 'models/gemini-3-flash-preview' },
    messages: { values: [{ role: 'user', content: expr('{{ $json.script_body.messages[1].content }}') }] }, simplify: true, jsonOutput: true,
    options: { systemMessage: expr('{{ $json.script_body.messages[0].content }}'), maxOutputTokens: 4000, temperature: 0.4, thinkingBudget: 0 } } } });
${codeNode('checkScript', 'Check script', code('03-check-script.js'))}
const scriptOk = ifElse({ version: 2.2, config: { name: 'Script OK?', parameters: { conditions: {
  options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
  conditions: [{ leftValue: expr('{{ $json.ok }}'), operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' } } } });
const speak = node({ type: '@n8n/n8n-nodes-langchain.minimax', version: 1.2, config: { name: 'Speak (AI voice)', retryOnFail: true, maxTries: 3, waitBetweenTries: 5000,
  parameters: { resource: 'audio', operation: 'textToSpeech', modelId: 'speech-2.8-hd', text: expr('{{ $json.script }}'),
    voiceId: expr("{{ $('Config').first().json.voice }}"), downloadAudio: true,
    options: { audioFormat: 'mp3', languageBoost: 'Arabic', emotion: 'calm', speed: 1 } } } });
${codeNode('checkLength', 'Check length', code('04-check-length.js'))}
const lengthOk = ifElse({ version: 2.2, config: { name: 'Short enough?', parameters: { conditions: {
  options: { caseSensitive: true, leftValue: '', typeValidation: 'strict' },
  conditions: [{ leftValue: expr('{{ $json.ok }}'), operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' } } } });
const send = node({ type: 'n8n-nodes-base.telegram', version: 1.2, config: { name: 'Send voice (Telegram)', onError: 'continueRegularOutput', parameters: {
  resource: 'message', operation: 'sendAudio', chatId: expr('{{ $json.to }}'), binaryData: true, binaryPropertyName: 'data',
  additionalFields: { caption: expr('{{ $json.script }}'), title: expr("{{ 'تقرير ' + $json.student + ' الأسبوعي' }}"),
    performer: expr("{{ $('Config').first().json.teacher + ' · ' + $('Config').first().json.class_name }}"),
    fileName: expr("{{ $json.student + '.mp3' }}"), duration: expr('{{ Math.round($json.seconds) }}') } },
  credentials: ${cred('telegramApi', 'Telegram bot')} } });
${codeNode('markSent', 'Mark sent', code('05-mark-sent.js'))}
${codeNode('markReview', 'Mark for review', code('06-mark-review.js'))}
const update = node({ type: 'n8n-nodes-base.googleSheets', version: 4.5, config: { name: 'Update the sheet', parameters: {
  operation: 'update', documentId: { __rl: true, mode: 'id', value: expr("{{ $('Config').first().json.sheet_id }}") },
  sheetName: { __rl: true, mode: 'name', value: expr("{{ $('Config').first().json.sheet_tab }}") },
  columns: { mappingMode: 'defineBelow', matchingColumns: ['student'], value: { ${cols.map((c) => `${c}: expr('{{ $json.${c} }}')`).join(', ')} },
    schema: [${cols.map((c) => `{ id: ${J(c)}, displayName: ${J(c)}, required: false, defaultMatch: false, display: true, type: 'string', canBeUsedToMatch: true }`).join(', ')}] },
  options: { cellFormat: 'RAW' } }, credentials: ${cred('googleSheetsOAuth2Api', 'Google Sheets')} } });

export default workflow('parent-voice-report', 'D3 · parent-voice-report')
  .add(manual).to(config)
  .add(weekly).to(config)
  .add(config).to(read).to(pick).to(write).to(checkScript).to(scriptOk.onTrue(speak.to(checkLength.to(lengthOk.onTrue(send.to(markSent.to(update))).onFalse(markReview))))
    .onFalse(markReview))
  .add(markReview).to(update);
`;
mkdirSync(join(here, 'out'), { recursive: true });
writeFileSync(join(here, 'out', 'workflow-sdk.js'), sdk);
console.log('dev/out/workflow-sdk.js', sdk.length, 'chars');
