// Visual check: serves the site, scrolls to given fractions of the page, screenshots each.
//   node tools/shot.mjs --at=0,0.1,0.5 --w=1440 --h=900 --out=tools/.preview/shots
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const at = String(args.at ?? '0').split(',').map(Number);
const W = Number(args.w ?? 1440), H = Number(args.h ?? 900);
const out = args.out ?? 'tools/.preview/shots';
fs.mkdirSync(out, { recursive: true });

const server = await createServer({ root: process.cwd(), server: { port: 5198 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`http://localhost:${server.config.server.port}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
if (args.triggers) console.log(await page.evaluate(() => [...document.querySelectorAll('[data-section]')].map((el) => { const t = window.ScrollTrigger?.getAll().find((st) => st.trigger === el); return t ? `${el.dataset.section}: ${Math.round(t.start)}-${Math.round(t.end)}` : el.dataset.section; }).join(' | ')));
for (const [i, f] of at.entries()) {
  const y = Math.round(f <= 1 ? f * max : f);
  await page.evaluate((y) => { window.scrollTo(0, y); window.dispatchEvent(new Event('scroll')); }, y);
  await page.waitForTimeout(Number(args.wait ?? 1400));
  await page.screenshot({ path: `${out}/${String(i).padStart(2, '0')}_${f}.png` });
}
console.log(`scrollMax=${max}px  shots=${at.length}  errors=${errors.length}`);
errors.slice(0, 8).forEach((e) => console.log('  !', e));
await browser.close(); await server.close();
