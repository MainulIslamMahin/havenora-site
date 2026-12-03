// "HOME" text mask: the villa shows through giant letters; the O's stroke zooms until it fills the screen.
import { gsap, ScrollTrigger, reducedMotion } from '../smooth.js';
import { MASK } from '../config.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function initMask() {
  const section = document.querySelector('[data-section="mask"]');
  if (!section) return;
  const stage = section.querySelector('.mask__stage');
  const svg = section.querySelector('.mask__svg');
  const white = section.querySelector('.mask__white');
  const cover = section.querySelector('.mask__cover');
  const img = section.querySelector('.mask__img');
  const zoom = section.querySelector('.mask__zoom');
  const word = section.querySelector('.mask__word');
  const caption = section.querySelector('.mask__caption');

  const origin = { x: 0, y: 0 };

  function layout() {
    const w = stage.clientWidth, h = stage.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    for (const el of [white, cover, img]) { el.setAttribute('width', w); el.setAttribute('height', h); }
    // portrait screens stack the word on two lines (HO / ME) so the letters stay big
    const text = MASK.word;
    const lines = h > w * 1.15 ? [text.slice(0, Math.ceil(text.length / 2)), text.slice(Math.ceil(text.length / 2))] : [text];
    word.textContent = '';
    const spans = lines.map((t) => { const s = document.createElementNS(SVG_NS, 'tspan'); s.textContent = t; word.appendChild(s); return s; });
    word.setAttribute('font-size', 100);
    const len = Math.max(...spans.map((s) => s.getComputedTextLength()));
    const lineH = 0.86;
    const size = Math.min((w * 0.92 / len) * 100, (h * 0.62) / (lines.length * lineH));
    word.setAttribute('font-size', size);
    spans.forEach((s, i) => { s.setAttribute('x', w / 2); s.setAttribute('y', h / 2 + (i - (lines.length - 1) / 2) * size * lineH); });
    // zoom origin: middle of the left stroke of the zoom letter
    const ext = word.getExtentOfChar(MASK.zoomIndex);
    origin.x = ext.x + ext.width * MASK.strokeAt;
    origin.y = ext.y + ext.height / 2;
  }

  const build = () => {
    layout();
    if (reducedMotion) return;
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section, start: 'top top',
        end: () => `+=${window.innerHeight * MASK.scrollViewports}`,
        pin: stage, anticipatePin: 1, scrub: 0.6, invalidateOnRefresh: true,
        onRefresh: layout,
      },
      defaults: { ease: 'none' },
    });
    // letters rise into place
    tl.fromTo(zoom, { y: () => stage.clientHeight * 0.18, opacity: 1 }, { y: 0, duration: 0.18, ease: 'power3.out' }, 0);
    tl.fromTo(img, { scale: 1.25, svgOrigin: () => `${stage.clientWidth / 2} ${stage.clientHeight / 2}` }, { scale: 1.08, duration: 0.3 }, 0);
    tl.fromTo(caption.children, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, stagger: 0.025, duration: 0.08, ease: 'power2.out' }, 0.1);
    // hold, then zoom through the O
    tl.to(caption, { autoAlpha: 0, duration: 0.06 }, 0.34);
    tl.fromTo(zoom, { scale: 1 }, { scale: MASK.zoomScale, svgOrigin: () => `${origin.x} ${origin.y}`, duration: 0.56, ease: 'power3.in', immediateRender: false }, 0.36);
    tl.to(img, { scale: 1, duration: 0.56, ease: 'power2.inOut' }, 0.36);
    tl.to(cover, { opacity: 0, duration: 0.08 }, 0.86);
    return tl;
  };

  build();
  // keep the SVG unpainted (and its image unloaded) until the section is close: its mask text otherwise
  // counts as the page's main content (LCP), and the image would compete with the hero for bandwidth
  svg.style.visibility = 'hidden';
  ScrollTrigger.create({ trigger: section, start: 'top bottom+=100%', once: true, onEnter: () => { img.setAttribute('href', MASK.image); svg.style.visibility = ''; } });
  // the 900 weight is only fetched once something uses it: load it, then re-measure the letters
  document.fonts.load('900 100px "Inter Variable"').then(() => { layout(); ScrollTrigger.refresh(); });
  window.addEventListener('resize', layout);
}

export { SVG_NS };
