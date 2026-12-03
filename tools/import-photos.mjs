// Crops and converts still images from tools/incoming/ into public/images/*.webp.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const IN = 'tools/incoming', OUT = 'public/images';
const SLOTS = {
  keys: [2560, 1440], mask: [2560, 1440], stats: [1920, 1080],
  residential: [1200, 1600], land: [1200, 1600], apartments: [1200, 1600], flats: [1200, 1600], commercial: [1200, 1600],
};
fs.mkdirSync(OUT, { recursive: true });
const files = fs.readdirSync(IN);
let n = 0;
for (let [slot, [w, h]] of Object.entries(SLOTS)) {
  const f = files.find((x) => path.parse(x).name.toLowerCase() === slot && /\.(jpe?g|png|webp|avif)$/i.test(x));
  if (!f) continue;
  const src = path.join(IN, f);
  const meta = await sharp(src).metadata();
  if (meta.width < w * 0.6) console.warn(`  ! ${f} is only ${meta.width}px wide (ideal ${w}px); used at its own size`);
  // keep the source's own resolution when it is smaller than the slot (upscaling adds no detail), sharpen lightly
  const scale = Math.min(1, Math.max(meta.width / w, meta.height / h));
  const tw = Math.round(w * scale), th = Math.round(h * scale);
  let img = sharp(src).rotate().resize(tw, th, { fit: 'cover', position: sharp.strategy.attention, kernel: 'lanczos3' });
  if (scale < 1) img = img.sharpen({ sigma: 0.6 });
  await img.webp({ quality: 86 }).toFile(path.join(OUT, `${slot}.webp`));
  w = tw; h = th;
  console.log(`${f} -> ${OUT}/${slot}.webp (${w}x${h})`); n++;
}
console.log(n ? `${n} image(s) imported.` : `No matching images in ${IN}. Expected names: ${Object.keys(SLOTS).join(', ')}`);
