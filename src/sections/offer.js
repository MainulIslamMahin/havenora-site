// "What we offer": pinned horizontal track of category cards with 3D tilt, depth blur and a counter.
import { gsap, ScrollTrigger, reducedMotion, getLenis } from '../smooth.js';
import { CATEGORIES } from '../data/categories.js';

const pad = (n) => String(n).padStart(2, '0');

export function initOffer() {
  const section = document.querySelector('[data-section="offer"]');
  if (!section) return;
  const stage = section.querySelector('.offer__stage');
  const track = section.querySelector('[data-track]');
  const count = section.querySelector('[data-count]');
  const bar = section.querySelector('[data-bar]');
  section.querySelector('[data-total]').textContent = pad(CATEGORIES.length);

  track.innerHTML = CATEGORIES.map((c, i) => `
    <li class="card" data-card>
      <a class="card__link" href="#contact">
        <img class="card__img" src="${c.image}" alt="" loading="lazy" />
        <span class="card__num">${pad(i + 1)}</span>
        <span class="card__text">
          <span class="card__kicker">${c.kicker}</span>
          <span class="card__title">${c.title}</span>
          <span class="card__body">${c.body}</span>
        </span>
      </a>
    </li>`).join('');
  const cards = [...track.querySelectorAll('[data-card]')];
  const measureBodies = () => cards.forEach((c) => {
    const body = c.querySelector('.card__body');
    c.style.setProperty('--body-h', `${body.offsetHeight + parseFloat(getComputedStyle(body).marginTop)}px`);
  });
  measureBodies();
  window.addEventListener('resize', measureBodies);

  if (reducedMotion) { section.classList.add('is-static'); return; }

  const distance = () => track.scrollWidth - window.innerWidth;
  let focus = -1;

  function depth() {
    const vw = window.innerWidth, mid = vw / 2, phone = vw <= 820;
    let best = 0, bestD = Infinity;
    cards.forEach((card, i) => {
      const r = card.getBoundingClientRect();
      const d = (r.left + r.width / 2 - mid) / (vw * 0.55);
      const a = Math.min(1, Math.abs(d));
      gsap.set(card, {
        rotationY: -Math.max(-1, Math.min(1, d)) * (phone ? 14 : 26),
        z: -a * (phone ? 90 : 160),
        scale: 1 - a * 0.1,
        opacity: 1 - a * (phone ? 0.45 : 0.5),
        filter: `blur(${(a * (phone ? 2.5 : 6)).toFixed(2)}px)`,
      });
      if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
    });
    if (best !== focus) {
      focus = best;
      cards.forEach((c, i) => c.classList.toggle('is-focus', i === best));
      count.textContent = pad(best + 1);
      gsap.fromTo(count, { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.45, ease: 'power3.out' });
    }
  }

  const tween = gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: {
      trigger: section, start: 'top top',
      end: () => `+=${distance() * 1.15}`,
      pin: stage, anticipatePin: 1, scrub: 0.7, invalidateOnRefresh: true,
      onUpdate: (self) => { bar.style.transform = `scaleX(${self.progress})`; },
    },
    onUpdate: depth,
  });
  ScrollTrigger.addEventListener('refresh', depth);
  // keyboard users: tabbing to a card scrolls the page to the point where that card is centred
  cards.forEach((card, i) => card.addEventListener('focusin', () => {
    // the browser scrolls overflow:hidden ancestors to reveal focus; undo that, the track moves by transform
    stage.scrollLeft = 0; track.parentElement.scrollLeft = 0;
    const st = tween.scrollTrigger;
    const y = st.start + (st.end - st.start) * (i / (cards.length - 1));
    const lenis = getLenis();
    lenis ? lenis.scrollTo(y, { duration: 0.8 }) : window.scrollTo(0, y);
  }));
  depth();
}
