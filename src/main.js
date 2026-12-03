import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource-variable/inter/wght.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/nav.css';
import './styles/story.css';
import './styles/mask.css';
import './styles/offer.css';
import './styles/footer.css';

import { initSmoothScroll, ScrollTrigger } from './smooth.js';
import { initNav } from './sections/nav.js';
import { initStory } from './sections/story.js';
import { renderChapters } from './sections/chapters.js';
import { initMask } from './sections/mask.js';
import { initKeys } from './sections/keys.js';
import { initOffer } from './sections/offer.js';
import { initStats } from './sections/stats.js';
import { initFooter } from './sections/footer.js';

initSmoothScroll();
initNav();
// hero text goes in right away (it is the first thing people read); animations attach after fonts load
renderChapters(document.querySelector('[data-chapters]'), document.querySelector('[data-progress]'));

// Sections with pinned scroll triggers are created in page order once fonts are ready,
// so text measurements and pin positions are correct.
// Wait one painted frame first: setting up every section takes a while on slow phones, and the hero
// text should be on screen before that work starts.
const afterPaint = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
document.fonts.ready.then(afterPaint).then(() => {
  initStory();
  initMask();
  initKeys();
  initOffer();
  initStats();
  initFooter();
  ScrollTrigger.refresh();
  if (import.meta.env.DEV) window.ScrollTrigger = ScrollTrigger; // for tools/shot.mjs
});
