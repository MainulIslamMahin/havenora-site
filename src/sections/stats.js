// Stats with odometer counters: each digit rolls through several laps and lands on its value, once.
import { gsap, ScrollTrigger, reducedMotion } from '../smooth.js';
import { STATS, SINCE } from '../data/stats.js';

const LAPS = 2;

// Builds odometer markup for a value like "2,400" into el; returns the digit strips.
function odometer(el, value) {
  el.innerHTML = `<span class="sr-only">${value}</span>`;
  const strips = [];
  for (const ch of value) {
    if (/\d/.test(ch)) {
      const d = Number(ch);
      const col = document.createElement('span'); col.className = 'odo__col'; col.setAttribute('aria-hidden', 'true');
      const strip = document.createElement('span'); strip.className = 'odo__strip';
      const seq = [];
      for (let l = 0; l < LAPS; l++) for (let n = 0; n < 10; n++) seq.push(n);
      for (let n = 0; n <= d; n++) seq.push(n);
      strip.innerHTML = seq.map((n) => `<span>${n}</span>`).join('');
      strip.dataset.target = seq.length - 1;
      strip.dataset.len = seq.length;
      col.appendChild(strip); el.appendChild(col); strips.push(strip);
    } else {
      const s = document.createElement('span'); s.className = 'odo__fixed'; s.setAttribute('aria-hidden', 'true'); s.textContent = ch; el.appendChild(s);
    }
  }
  return strips;
}

function roll(strips, delay = 0) {
  strips.forEach((strip, i) => {
    const pct = (-Number(strip.dataset.target) / Number(strip.dataset.len)) * 100;
    if (reducedMotion) { gsap.set(strip, { yPercent: pct }); return; }
    gsap.fromTo(strip, { yPercent: 0 }, { yPercent: pct, duration: 2.2 + i * 0.25, delay, ease: 'expo.out' });
  });
}

export function initStats() {
  const section = document.querySelector('[data-section="stats"]');
  if (!section) return;
  const grid = section.querySelector('[data-stats]');
  grid.innerHTML = STATS.map((s) => `
    <div class="stat">
      <dt class="stat__value odo" data-odo></dt>
      <dd class="stat__label">${s.label}</dd>
    </div>`).join('');

  const groups = [];
  groups.push(odometer(section.querySelector('[data-since]'), SINCE));
  grid.querySelectorAll('.stat__value').forEach((el, i) => groups.push(odometer(el, STATS[i].value)));

  ScrollTrigger.create({
    trigger: section, start: 'top 65%', once: true,
    onEnter: () => groups.forEach((g, i) => roll(g, i * 0.12)),
  });
  if (reducedMotion) return;

  gsap.from(grid.querySelectorAll('.stat'), { y: 50, autoAlpha: 0, stagger: 0.1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: section, start: 'top 65%' } });
  gsap.fromTo(section.querySelector('.stats__bg'), { yPercent: -8, scale: 1.15 }, { yPercent: 8, scale: 1.15, ease: 'none', scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true } });
  section.querySelectorAll('.stats__ghost').forEach((g, i) => {
    gsap.fromTo(g, { xPercent: i ? -6 : 6 }, { xPercent: i ? 6 : -6, ease: 'none', scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}
