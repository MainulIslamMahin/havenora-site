// Turns the AI story video(s) in tools/incoming/ into the scroll frame sequence.
//   story.mp4            one finished video, or
//   story-1.mp4 ...      clips joined in numeric order
// Options: --count=180 (frames to keep), --trim=0.15 (seconds cut from each clip join to hide repeats)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const COUNT = Number(args.count ?? 180);
const TRIM = Number(args.trim ?? 0.15);
const IN = 'tools/incoming';

const all = fs.readdirSync(IN).filter((f) => /^story(-\d+)?\.(mp4|mov|webm|mkv)$/i.test(f));
const single = all.find((f) => /^story\.\w+$/i.test(f));
const clips = single ? [single] : all.filter((f) => /-\d+\./.test(f)).sort((a, b) => parseInt(a.match(/-(\d+)/)[1]) - parseInt(b.match(/-(\d+)/)[1]));
if (!clips.length) { console.error(`No story video found in ${IN} (story.mp4 or story-1.mp4, story-2.mp4 ...)`); process.exit(1); }
console.log('clips:', clips.join(', '));

const probe = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());

// 1. join clips (re-encoded so differing resolutions/fps are fine), trimming the duplicate frame at each join
const tmp = path.join(IN, '_joined.mp4');
const inputs = clips.flatMap((c) => ['-i', path.join(IN, c)]);
const parts = clips.map((c, i) => {
  const start = i === 0 ? 0 : TRIM;
  return `[${i}:v]trim=start=${start},setpts=PTS-STARTPTS,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30,setsar=1[v${i}]`;
});
const filter = `${parts.join(';')};${clips.map((_, i) => `[v${i}]`).join('')}concat=n=${clips.length}:v=1:a=0[out]`;
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', filter, '-map', '[out]', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', tmp], { stdio: 'inherit' });

// 2. sample COUNT evenly spaced frames, desktop + mobile
const dur = probe(tmp);
const fps = (COUNT / dur).toFixed(5);
for (const [dir, w, q] of [['public/frames/story', 1600, 80], ['public/frames/story-m', 960, 72]]) {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-vf', `fps=${fps},scale=${w}:-2:flags=lanczos`, '-frames:v', String(COUNT), '-c:v', 'libwebp', '-quality', String(q), path.join(dir, '%04d.webp')], { stdio: 'inherit' });
}
fs.rmSync(tmp);
const written = fs.readdirSync('public/frames/story').filter((f) => f.endsWith('.webp')).length;

// 3. keep src/config.js in sync
const cfg = 'src/config.js';
fs.writeFileSync(cfg, fs.readFileSync(cfg, 'utf8').replace(/count: \d+,/, `count: ${written},`));
console.log(`${written} frames from ${dur.toFixed(1)}s of video -> public/frames/story(-m). config count = ${written}`);
