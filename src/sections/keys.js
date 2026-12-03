// "Your place, ready": full-bleed villa at dusk; headline and key facts rise in while pinned.
import { gsap, reducedMotion } from '../smooth.js';
import { KEY_FACTS } from '../data/categories.js';

export function initKeys() {
  const section = document.querySelector('[data-section="keys"]');
  if (!section) return;
  const facts = section.querySelector('[data-facts]');
  facts.innerHTML = KEY_FACTS.map((f) => `
    <div class="fact">
      <dt class="fact__value">${f.value}<span>${f.unit}</span></dt>
      <dd class="fact__label">${f.label}</dd>
    </div>`).join('');
  if (reducedMotion) return;

  const stage = section.querySelector('.keys__stage');
  const tl = gsap.timeline({
    scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${window.innerHeight * 1.2}`, pin: stage, anticipatePin: 1, scrub: 0.6 },
  });
  tl.fromTo(section.querySelector('.keys__img'), { scale: 1.12 }, { scale: 1, ease: 'none', duration: 1 }, 0);
  tl.from(section.querySelectorAll('.keys__line'), { yPercent: 70, opacity: 0, filter: 'blur(8px)', stagger: 0.06, duration: 0.3, ease: 'power3.out' }, 0.05);
  tl.from(section.querySelectorAll('.fact'), { y: 40, autoAlpha: 0, stagger: 0.07, duration: 0.3, ease: 'power3.out' }, 0.25);
}
