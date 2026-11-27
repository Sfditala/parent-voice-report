// Writes assets/banner.svg.   node dev/make-banner.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');
mkdirSync(out, { recursive: true });
const SANS = 'Segoe UI, Inter, Helvetica, Arial, sans-serif';
const MONO = 'Consolas, Menlo, monospace';
const A = '#a78bfa';
const steps = ['One row per student', 'Script in dialect', 'Checked in code', 'Voice (≤ 35 s)', 'Telegram'];
const x0 = 120, x1 = 1080, gap = (x1 - x0) / (steps.length - 1);
// a small waveform inside each box
const wave = (x) => [-12, -6, 0, 6, 12].map((dx, i) => `<rect x="${x + dx - 1.5}" y="${244 - [6, 12, 16, 10, 5][i]}" width="3" height="${[12, 24, 32, 20, 10][i]}" rx="1.5" fill="${A}"/>`).join('');
const boxes = steps.map((s, i) => {
  const x = x0 + i * gap;
  return `<rect class="pulse" style="animation-delay:${(i * 1.0).toFixed(1)}s" x="${x - 30}" y="214" width="60" height="60" rx="14" fill="#161616" stroke="#3a3a3a" stroke-width="2"/>`
    + (i === 3 ? wave(x) : `<circle cx="${x}" cy="244" r="8" fill="${i === 2 ? A : '#6b7280'}"/>`)
    + `<text x="${x}" y="302" text-anchor="middle" font-family="${SANS}" font-size="17" fill="#d0d0d0">${s}</text>`;
}).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 340" width="1200" height="340" role="img" aria-label="A voice note for every parent, every Thursday. One row per student becomes a 20-second voice message in Levantine Arabic, checked in code before it's sent.">`
  + `<style>.pulse{animation:p 5.5s infinite both}.dot{offset-path:path('M${x0} 244 H${x1}');animation:m 5.5s infinite linear}@keyframes m{0%{offset-distance:0%;opacity:0}4%{opacity:1}72%{offset-distance:100%;opacity:1}78%,100%{offset-distance:100%;opacity:0}}@keyframes p{0%,100%{stroke:#3a3a3a}6%,16%{stroke:${A}}26%{stroke:#3a3a3a}}@media (prefers-reduced-motion:reduce){.pulse,.dot{animation:none}.dot{opacity:0}}</style>`
  + `<defs><pattern id="g" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#fff" fill-opacity=".07"/></pattern></defs>`
  + `<rect width="1200" height="340" rx="18" fill="#0a0a0a"/><rect width="1200" height="340" rx="18" fill="url(#g)"/>`
  + `<text x="60" y="100" font-family="${SANS}" font-size="52" font-weight="650" letter-spacing="-2" fill="#f5f5f5">A voice note for every parent, <tspan fill="${A}">every Thursday.</tspan></text>`
  + `<text x="62" y="146" font-family="${MONO}" font-size="19" fill="#a1a1a1">One row per student → 20 seconds in Levantine Arabic, checked in code before it's sent.</text>`
  + `<path d="M${x0} 244 H${x1}" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>${boxes}<circle class="dot" r="6" fill="${A}"/></svg>`;
writeFileSync(join(out, 'banner.svg'), svg);
console.log('assets/banner.svg');
