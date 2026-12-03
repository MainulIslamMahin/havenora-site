// Pinned scroll story: scroll position scrubs the frame sequence on a canvas.
import { gsap, ScrollTrigger, reducedMotion } from '../smooth.js';
import { STORY } from '../config.js';
import { createImageSequence } from '../engine/frameSource.js';
import { createCanvasPlayer } from '../engine/canvasPlayer.js';
import { renderChapters, addChapterTweens, updateProgress } from './chapters.js';

export function initStory() {
  const section = document.querySelector('[data-section="story"]');
  if (!section) return;
  const stage = section.querySelector('.story__stage');
  const canvas = section.querySelector('.story__canvas');
  const poster = section.querySelector('.story__poster');
  const loader = section.querySelector('.story__loader');
  const { chapters, segs } = renderChapters(section.querySelector('[data-chapters]'), section.querySelector('[data-progress]'));

  const mobile = window.matchMedia(`(max-width: ${STORY.mobileBreakpoint}px)`).matches;
  const source = createImageSequence({ count: STORY.count, url: mobile ? STORY.mobile : STORY.desktop });
  const portrait = () => mobile && window.innerHeight > window.innerWidth;
  const player = createCanvasPlayer(canvas, source, { focusX: mobile ? 0.62 : 0.5, area: () => (portrait() ? 0.58 : 1) });

  source.ready.then(() => { player.resize(); poster.classList.add('is-hidden'); });
  source.onProgress((n, total) => {
    loader.style.setProperty('--p', n / total);
    if (n === total) loader.classList.add('is-done');
  });

  const state = { frame: 0 };
  const last = STORY.count - 1;

  if (reducedMotion) {
    source.ready.then(() => player.draw(Math.round(last * 0.8)));
    section.classList.add('is-static');
    return { player, source };
  }

  // Scroll length: ~6 viewports for the whole story (the demo's slow, deliberate pacing).
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: () => `+=${window.innerHeight * STORY.scrollViewports}`,
      pin: stage,
      scrub: 0.6,
      invalidateOnRefresh: true,
    },
  });
  tl.to(state, {
    frame: last, ease: 'none', duration: 1,
    onUpdate: () => { player.draw(Math.round(state.frame)); updateProgress(segs, state.frame / last); },
  }, 0);
  addChapterTweens(tl, chapters);
  updateProgress(segs, 0);
  tl.to('.scroll-hint', { autoAlpha: 0, duration: 0.03 }, 0);

  window.__story = { player, source, trigger: tl.scrollTrigger };
  return { player, source, timeline: tl };
}

export { ScrollTrigger };
