// Scroll-smoothness check: wheel-scrolls through the story and measures frame times.
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const FROM = Number(args.from ?? 0), STEPS = Number(args.steps ?? 90);

const server = await createServer({ root: process.cwd(), server: { port: 5197 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`http://localhost:${server.config.server.port}/`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__story && window.__story.source.loaded === window.__story.source.count, null, { timeout: 60000 });
if (FROM) { await page.evaluate((y) => window.scrollTo(0, y), FROM); await page.waitForTimeout(1500); }
await page.evaluate(() => {
  window.__ft = []; let last = performance.now();
  const loop = (t) => { window.__ft.push(t - last); last = t; if (window.__ft.length < 100000) requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});
await page.mouse.move(700, 450);
for (let i = 0; i < STEPS; i++) { await page.mouse.wheel(0, 70); await page.waitForTimeout(16); }
await page.waitForTimeout(1500);
const r = await page.evaluate(() => {
  const f = window.__ft.slice(5); const s = [...f].sort((a, b) => a - b);
  return { frames: f.length, avg: f.reduce((a, b) => a + b, 0) / f.length, p95: s[Math.floor(s.length * 0.95)], max: s[s.length - 1], over20: f.filter((x) => x > 20).length, frame: window.__story.player.frame, scroll: scrollY };
});
console.log(`frames=${r.frames} avg=${r.avg.toFixed(1)}ms p95=${r.p95.toFixed(1)}ms max=${r.max.toFixed(1)}ms janky(>20ms)=${r.over20}  storyFrame=${r.frame} scrollY=${Math.round(r.scroll)}`);
await browser.close(); await server.close();
