// Turns the supplied logo (on white) into transparent brand assets.
import sharp from 'sharp';

const SRC = 'tools/logo-source.png';
const OUT = 'public/brand';
const STONE = [233, 228, 218];

const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;

// Source already has alpha. Drop near-white separator strokes; recolour navy for dark backgrounds.
function keyed(variant, keep) {
  const out = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (!keep(x, y)) continue;
    let r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
    if (a < 8) continue;
    const lo = Math.min(r, g, b);
    if (lo > 200) a = Math.round(a * Math.max(0, (235 - lo) / 35)); // fade white gaps out
    if (a < 8) continue;
    const isNavy = b >= r;
    if (variant === 'light' && isNavy) [r, g, b] = STONE;
    out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = a;
  }
  return sharp(out, { raw: { width: W, height: H, channels: 4 } });
}

const sx = W / 1774, sy = H / 887; // regions measured on the 1774x887 original
const inMark = (x, y) => x < 565 * sx || y > 585 * sy;
const noTagline = (x, y) => !(x > 565 * sx && y > 515 * sy && y < 590 * sy);
const all = () => true;

async function save(variant, keep, name, height) {
  const buf = await keyed(variant, keep).png().toBuffer();
  await sharp(buf).trim({ threshold: 1 }).resize({ height }).png({ compressionLevel: 9 }).toFile(`${OUT}/${name}`);
  if (name.startsWith('logo')) await sharp(`${OUT}/${name}`).webp({ quality: 90, alphaQuality: 100 }).toFile(`${OUT}/${name.replace('.png', '.webp')}`);
  console.log('wrote', name);
}

await save('light', noTagline, 'logo-light.png', 160);   // nav on dark
await save('dark', noTagline, 'logo-dark.png', 160);     // nav on light
await save('light', all, 'logo-full-light.png', 320);    // footer lockup w/ tagline
await save('dark', all, 'logo-full-dark.png', 320);
await save('dark', inMark, 'mark.png', 256);             // favicon / small slots
await save('light', inMark, 'mark-light.png', 256);
