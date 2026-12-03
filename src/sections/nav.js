// Fixed nav: glass background after the hero starts, hides on scroll down, returns on scroll up.
import { ScrollTrigger, getLenis } from '../smooth.js';

export function initNav() {
  const nav = document.querySelector('[data-nav]');
  if (!nav) return;
  ScrollTrigger.create({
    start: 'top -80',
    end: 'max',
    onUpdate: (self) => {
      nav.classList.toggle('is-scrolled', self.scroll() > 80);
      nav.classList.toggle('is-hidden', !nav.classList.contains('is-open') && self.direction === 1 && self.scroll() > 400);
    },
  });
  initMenu(nav);
}

function initMenu(nav) {
  const btn = nav.querySelector('[data-menu-btn]');
  const menu = document.querySelector('[data-menu]');
  if (!btn || !menu) return;
  const setOpen = (open) => {
    btn.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('menu-open', open);
    if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('is-open')); getLenis()?.stop(); menu.querySelector('a').focus(); }
    else { menu.classList.remove('is-open'); getLenis()?.start(); setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 500); }
  };
  btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));
  // capture phase: close (and restart scrolling) before the link's own smooth-scroll handler runs
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); btn.focus(); } });
}
