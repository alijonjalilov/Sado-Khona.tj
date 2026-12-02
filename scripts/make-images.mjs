// Renders public/images/og-image.png and app icons from HTML with the site fonts. Run: node scripts/make-images.mjs
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fonts = `file://${root}/public/fonts`;
const css = `@font-face{font-family:Lora;src:url(${fonts}/lora.woff)}@font-face{font-family:Inter;src:url(${fonts}/inter-regular.woff)}
body{margin:0;background:#101010;color:#F0EDE6;font-family:Inter}`;
const arch = (stroke, w) => `<path d="M40 300 V150 C40 98 96 66 150 34 C204 66 260 98 260 150 V300" fill="none" stroke="${stroke}" stroke-width="${w}"/>`;
const bars = Array.from({ length: 70 }, (_, i) => { const h = 4 + Math.sin(Math.PI * i / 70) * (8 + 22 * Math.abs(Math.sin(i * 0.9))); return `<rect x="${i * 9}" y="${40 - h}" width="3" height="${h * 2}" rx="1.5" fill="#F0EDE6" opacity="0.35"/>`; }).join('');
const og = `<html><style>${css}</style><body style="width:1200px;height:630px;position:relative;overflow:hidden">
<svg viewBox="0 0 300 300" style="position:absolute;right:70px;top:70px;width:420px;height:420px">${arch('#B64A43', 2)}</svg>
<div style="position:absolute;left:80px;top:96px">
<div style="font-family:Lora;font-size:30px;color:#B64A43">SADO-KHONA</div>
<div style="font-family:Lora;font-size:104px;line-height:1;margin-top:26px;letter-spacing:-1px">САДОХОНА</div>
<div style="font-family:Lora;font-size:40px;margin-top:28px">Ҳикояҳое, ки бояд шунид</div>
<div style="font-size:24px;opacity:.6;margin-top:16px">Истории, которые стоит услышать · The World of Audio</div></div>
<svg viewBox="0 0 630 80" style="position:absolute;left:80px;bottom:60px;width:630px;height:80px">${bars}</svg></body></html>`;
const icon = (s) => `<html><style>${css}</style><body style="width:${s}px;height:${s}px;display:flex;align-items:center;justify-content:center">
<svg viewBox="0 0 64 64" width="${s * 0.8}" height="${s * 0.8}"><path d="M14 56 V30 C14 20 22 14 32 7 C42 14 50 20 50 30 V56" fill="none" stroke="#B64A43" stroke-width="4"/>
<g stroke="#F0EDE6" stroke-width="3.4" stroke-linecap="round"><line x1="24" y1="38" x2="24" y2="46"/><line x1="29" y1="33" x2="29" y2="51"/><line x1="34" y1="36" x2="34" y2="48"/><line x1="39" y1="39" x2="39" y2="45"/></g></svg></body></html>`;
const b = await chromium.launch({ channel: 'chrome' });
const shoot = async (html, w, h, file) => { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.setContent(html, { waitUntil: 'load' }); await p.waitForTimeout(300); await p.screenshot({ path: `${root}/public/images/${file}` }); await p.close(); };
await shoot(og, 1200, 630, 'og-image.png');
await shoot(icon(192), 192, 192, 'icon-192.png');
await shoot(icon(512), 512, 512, 'icon-512.png');
await b.close();
console.log('images ok');
