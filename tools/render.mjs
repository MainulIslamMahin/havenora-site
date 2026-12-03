// Renders the Havenora story frames and still images with headless Chrome.
//   node tools/render.mjs --preview          sample frames + stills into a contact sheet
//   node tools/render.mjs --story=180        full frame sequence  -> public/frames/story/
//   node tools/render.mjs --stills           still images         -> public/images/
//   add --mobile to also write a 960px sequence -> public/frames/story-m/
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PREVIEW_DIR = args.out || 'tools/.preview';

const server = await createServer({ root: process.cwd(), server: { port: 5199, strictPort: false }, logLevel: 'error' });
await server.listen();
const url = `http://localhost:${server.config.server.port}/tools/render/index.html`;

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(`[page ${m.type()}]`, m.text()); });
page.on('pageerror', (e) => console.log('[page error]', e.message));
await page.goto(url);
await page.waitForFunction(() => window.ready === true, null, { timeout: 120000 });
console.log('renderer:', await page.evaluate(() => { const gl = document.querySelector('canvas').getContext('webgl2'); const d = gl.getExtension('WEBGL_debug_renderer_info'); return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown'; }));

const toBuf = (dataUrl) => Buffer.from(dataUrl.split(',')[1], 'base64');
const pad = (n) => String(n).padStart(4, '0');

async function story(count, dir, w, h) {
  fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1);
    const buf = toBuf(await page.evaluate(([t, w, h]) => window.renderStory(t, w, h), [t, w, h]));
    fs.writeFileSync(path.join(dir, `${pad(i + 1)}.webp`), buf);
    if (args.mobile) {
      fs.mkdirSync(dir + '-m', { recursive: true });
      await sharp(buf).resize({ width: 960 }).webp({ quality: 74 }).toFile(path.join(dir + '-m', `${pad(i + 1)}.webp`));
    }
    if (i % 10 === 0 || i === count - 1) console.log(`story ${i + 1}/${count}  ${((Date.now() - t0) / (i + 1) / 1000).toFixed(2)}s/frame`);
  }
}

async function stills(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const names = await page.evaluate(() => window.stillNames);
  for (const n of names) {
    const buf = toBuf(await page.evaluate((n) => window.renderStill(n), n));
    fs.writeFileSync(path.join(dir, `${n}.webp`), buf);
    console.log('still', n);
  }
  return names;
}

async function sheet(files, out, cols, tileW) {
  const metas = await Promise.all(files.map((f) => sharp(f).metadata()));
  const tiles = await Promise.all(files.map((f, i) => sharp(f).resize({ width: tileW, height: Math.round(tileW * metas[i].height / metas[i].width) }).png().toBuffer()));
  const th = Math.max(...files.map((_, i) => Math.round(tileW * metas[i].height / metas[i].width)));
  const rows = Math.ceil(files.length / cols);
  await sharp({ create: { width: cols * tileW, height: rows * th, channels: 3, background: '#000' } })
    .composite(tiles.map((b, i) => ({ input: b, left: (i % cols) * tileW, top: Math.floor(i / cols) * th })))
    .png().toFile(out);
  console.log('sheet', out);
}

try {
  if (args.preview) {
    const dir = path.join(PREVIEW_DIR, 'story');
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const ts = [0, 0.1, 0.2, 0.26, 0.32, 0.4, 0.46, 0.55, 0.62, 0.7, 0.78, 0.84, 0.9, 0.95, 1];
    for (const [i, t] of ts.entries()) fs.writeFileSync(path.join(dir, `${pad(i)}.webp`), toBuf(await page.evaluate(([t]) => window.renderStory(t, 960, 540), [t])));
    await sheet(ts.map((_, i) => path.join(dir, `${pad(i)}.webp`)), path.join(PREVIEW_DIR, 'story-sheet.png'), 4, 480);
    const names = await stills(path.join(PREVIEW_DIR, 'stills'));
    await sheet(names.map((n) => path.join(PREVIEW_DIR, 'stills', `${n}.webp`)), path.join(PREVIEW_DIR, 'stills-sheet.png'), 4, 400);
  }
  if (args.story) await story(Number(args.story), 'public/frames/story', 1600, 900);
  if (args.stills) await stills('public/images');
} finally {
  await browser.close();
  await server.close();
}
