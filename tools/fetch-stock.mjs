// Fetches real stock photos from the official Pexels API for the site's image slots.
//
//   PEXELS_API_KEY=xxxx node tools/fetch-stock.mjs --candidates
//       downloads 4 candidates per slot to tools/incoming/candidates/ and builds a contact sheet
//   PEXELS_API_KEY=xxxx node tools/fetch-stock.mjs --use=residential:2,land:1,...
//       downloads the chosen candidates in full size to tools/incoming/<slot>.jpg
//       (slots not listed use candidate 1), then run `npm run photos`
//
// Pexels licence: free for commercial use, no attribution required. Credits are still written to
// tools/incoming/CREDITS.md so you can credit photographers if you wish.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const KEY = process.env.PEXELS_API_KEY || args.key;
if (!KEY) { console.error('Set PEXELS_API_KEY (free key: https://www.pexels.com/api/)'); process.exit(1); }

const OUT = 'tools/incoming';
const CAND = path.join(OUT, 'candidates');
const SLOTS = {
  residential: { q: 'modern luxury villa pool exterior', orientation: 'portrait' },
  land:        { q: 'empty land plot hills countryside', orientation: 'portrait' },
  apartments:  { q: 'modern apartment building balconies', orientation: 'portrait' },
  flats:       { q: 'modern residential building facade', orientation: 'portrait' },
  commercial:  { q: 'modern glass office building', orientation: 'portrait' },
  keys:        { q: 'luxury modern house dusk lights', orientation: 'landscape' },
  mask:        { q: 'modern villa infinity pool sunset', orientation: 'landscape' },
  stats:       { q: 'house construction concrete building site', orientation: 'landscape' },
};
const only = args.slots ? String(args.slots).split(',') : Object.keys(SLOTS);

async function search(slot) {
  const { q, orientation } = SLOTS[slot];
  const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(args[`q-${slot}`] || q)}&orientation=${orientation}&size=large&per_page=12`;
  const res = await fetch(url, { headers: { Authorization: KEY } });
  if (!res.ok) throw new Error(`Pexels ${res.status} ${res.statusText} for ${slot}`);
  const { photos } = await res.json();
  const minW = orientation === 'portrait' ? 1200 : 2400;
  return photos.filter((p) => Math.min(p.width, p.height * (orientation === 'portrait' ? 3 / 4 : 16 / 9)) >= minW);
}

async function download(url, file) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download ${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await sharp(buf).metadata(); // refuse anything that is not an image
  fs.writeFileSync(file, buf);
}

if (args.candidates) {
  fs.mkdirSync(CAND, { recursive: true });
  const index = {};
  const tiles = [];
  for (const slot of only) {
    const photos = (await search(slot)).slice(0, 4);
    index[slot] = photos.map((p) => ({ id: p.id, w: p.width, h: p.height, by: p.photographer, page: p.url, full: p.src.original, alt: p.alt }));
    for (const [i, p] of photos.entries()) {
      const f = path.join(CAND, `${slot}-${i + 1}.jpg`);
      await download(p.src.large, f);
      tiles.push({ f, label: `${slot} ${i + 1}` });
    }
    console.log(`${slot}: ${photos.length} candidates`);
  }
  fs.writeFileSync(path.join(CAND, 'index.json'), JSON.stringify(index, null, 2));
  // contact sheet: one row per slot
  const W = 300, H = 300, rows = only.length;
  const comps = [];
  for (const t of tiles) {
    const [slot, n] = t.label.split(' ');
    const r = only.indexOf(slot), c = Number(n) - 1;
    const img = await sharp(t.f).resize(W, H, { fit: 'cover' }).toBuffer();
    const tag = Buffer.from(`<svg width="${W}" height="28"><rect width="${W}" height="28" fill="rgba(0,0,0,.65)"/><text x="8" y="19" font-family="Arial" font-size="15" fill="#fff">${t.label}</text></svg>`);
    comps.push({ input: img, left: c * W, top: r * H }, { input: tag, left: c * W, top: r * H });
  }
  await sharp({ create: { width: 4 * W, height: rows * H, channels: 3, background: '#111' } }).composite(comps).png().toFile(path.join(CAND, 'sheet.png'));
  console.log(`contact sheet: ${CAND}/sheet.png`);
}

if (args.use) {
  const index = JSON.parse(fs.readFileSync(path.join(CAND, 'index.json'), 'utf8'));
  const picks = Object.fromEntries(String(args.use === true ? '' : args.use).split(',').filter(Boolean).map((s) => s.split(':')));
  const credits = ['# Photo credits (Pexels)', ''];
  for (const slot of Object.keys(index)) {
    const n = Number(picks[slot] || 1);
    const p = index[slot][n - 1];
    if (!p) { console.warn(`no candidate ${n} for ${slot}`); continue; }
    await download(p.full, path.join(OUT, `${slot}.jpg`));
    credits.push(`- **${slot}**: photo by ${p.by}, ${p.page}`);
    console.log(`${slot}: candidate ${n} (${p.w}x${p.h}) by ${p.by}`);
  }
  fs.writeFileSync(path.join(OUT, 'CREDITS.md'), credits.join('\n') + '\n');
  console.log('done. now run: npm run photos');
}
