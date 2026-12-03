// Renders story chapters + progress bar, and adds their crossfades to the story timeline.
import { gsap } from '../smooth.js';
import { CHAPTERS } from '../data/chapters.js';
import { BRAND } from '../config.js';

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function renderChapters(root, progressRoot) {
  if (root.dataset.rendered) return { chapters: [...root.querySelectorAll('.chapter')], segs: [...progressRoot.querySelectorAll('.progress__seg')] };
  root.dataset.rendered = '1';
  root.innerHTML = CHAPTERS.map((c, i) => {
    const [first, ...rest] = c.title.split('|');
    const tag = i === 0 ? 'h1' : 'h2';
    return `
      <article class="chapter" data-chapter="${i}">
        <p class="eyebrow chapter__line">${esc(c.eyebrow)}</p>
        <${tag} class="display chapter__title">
          <span class="chapter__line">${esc(first)}</span>
          ${rest.map((r) => `<span class="chapter__line"><em>${esc(r)}</em></span>`).join('')}
        </${tag}>
        <p class="chapter__body chapter__line">${esc(c.body)}</p>
        ${c.tagline ? `<p class="chapter__tagline chapter__line">${esc(BRAND.tagline)}</p>` : ''}
      </article>`;
  }).join('');

  progressRoot.innerHTML = CHAPTERS.map((c, i) => `
    <div class="progress__seg" data-seg="${i}">
      <span class="progress__label">${esc(c.label)}</span>
      <span class="progress__track"><span class="progress__fill"></span></span>
    </div>`).join('');

  return {
    chapters: [...root.querySelectorAll('.chapter')],
    segs: [...progressRoot.querySelectorAll('.progress__seg')],
  };
}

// tl: story timeline with total duration 1 (same scale as chapter `at` values)
export function addChapterTweens(tl, chapters) {
  const IN = 0.045, OUT = 0.035;
  chapters.forEach((el, i) => {
    const lines = el.querySelectorAll('.chapter__line');
    const [start, end] = CHAPTERS[i].at;
    if (i === 0) {
      gsap.set(lines, { autoAlpha: 1 });
    } else {
      gsap.set(lines, { autoAlpha: 0, yPercent: 60, filter: 'blur(10px)' });
      tl.to(lines, { autoAlpha: 1, yPercent: 0, filter: 'blur(0px)', duration: IN, stagger: 0.008, ease: 'power3.out' }, start);
    }
    if (end < 1) {
      tl.to(lines, { autoAlpha: 0, yPercent: -50, filter: 'blur(8px)', duration: OUT, stagger: 0.005, ease: 'power2.in' }, end - OUT);
    }
  });
}

// p: story progress 0..1
export function updateProgress(segs, p) {
  segs.forEach((seg, i) => {
    const [start] = CHAPTERS[i].at;
    const next = CHAPTERS[i + 1] ? CHAPTERS[i + 1].at[0] : 1;
    const f = Math.min(1, Math.max(0, (p - start) / (next - start)));
    seg.style.setProperty('--f', f.toFixed(4));
    seg.classList.toggle('is-active', p >= start && (p < next || (i === segs.length - 1 && p >= start)));
  });
}
