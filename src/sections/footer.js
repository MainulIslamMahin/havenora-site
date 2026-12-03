// Closing CTA with a front-end-only enquiry form, footer links, and the giant wordmark reveal.
import { gsap, reducedMotion } from '../smooth.js';
import { CATEGORIES } from '../data/categories.js';
import { CONTACT } from '../data/contact.js';

export function initFooter() {
  const footer = document.querySelector('[data-section="footer"]');
  if (!footer) return;

  footer.querySelector('[data-chips]').innerHTML = CATEGORIES.map((c, i) => `
    <label class="chip"><input type="checkbox" name="interest" value="${c.title}" ${i === 0 ? 'checked' : ''} /><span>${c.title}</span></label>`).join('');
  footer.querySelector('[data-foot-cats]').innerHTML = CATEGORIES.map((c) => `<li><a href="#properties">${c.title}</a></li>`).join('');
  footer.querySelector('[data-social]').innerHTML = CONTACT.social.map((s) => `<li><a href="${s.href}" rel="noopener">${s.name}</a></li>`).join('');
  footer.querySelector('[data-contact]').innerHTML = `
    <li><span>Call</span><a href="tel:${CONTACT.phone.replace(/[^\d+]/g, '')}">${CONTACT.phone}</a></li>
    <li><span>Email</span><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></li>
    <li><span>Visit</span>${CONTACT.address}</li>
    <li><span>Hours</span>${CONTACT.hours}</li>`;
  footer.querySelector('[data-year]').textContent = new Date().getFullYear();

  // Form: validates in the browser. Not connected to a backend yet:
  // send `data` to your CRM, email service or API inside submit() when ready.
  const form = footer.querySelector('[data-form]');
  const status = form.querySelector('.form__status');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    form.querySelectorAll('.field').forEach((f) => f.classList.remove('is-invalid'));
    const bad = [...form.querySelectorAll('input[required]')].filter((i) => !i.checkValidity());
    bad.forEach((i) => i.closest('.field').classList.add('is-invalid'));
    if (bad.length) { status.textContent = 'Please fill in the highlighted fields.'; bad[0].focus(); return; }
    const data = Object.fromEntries(new FormData(form));
    data.interest = new FormData(form).getAll('interest');
    submit(data);
  });
  function submit(data) {
    console.info('[Havenora enquiry]', data);
    form.classList.add('is-sent');
    status.textContent = `Thank you, ${data.name.split(' ')[0]}. A Havenora advisor will call you within one business day.`;
    form.reset();
  }

  if (reducedMotion) return;
  gsap.from(footer.querySelectorAll('.cta__copy > *, .form'), {
    // opacity (not autoAlpha) keeps the buttons and form fields in the keyboard tab order before they reveal
    y: 50, opacity: 0, stagger: 0.08, duration: 1, ease: 'power3.out',
    scrollTrigger: { trigger: footer.querySelector('.cta'), start: 'top 70%' },
  });
  gsap.fromTo(footer.querySelector('.cta__bg'), { yPercent: -10 }, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: footer.querySelector('.cta'), start: 'top bottom', end: 'bottom top', scrub: true } });
  // wordmark: letters rise and draw together; crest and tagline fade in just before
  const wm = footer.querySelector('.wordmark');
  const wmTl = gsap.timeline({ scrollTrigger: { trigger: wm, start: 'top bottom', end: 'bottom bottom', scrub: 0.8 } });
  wmTl.fromTo(wm.querySelectorAll('.wordmark__rule'), { scaleX: 0 }, { scaleX: 1, ease: 'power2.out', duration: 0.35 }, 0)
    .fromTo(wm.querySelectorAll('.wordmark__mark, .wordmark__tag'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.08 }, 0.1)
    .fromTo(wm.querySelector('.wordmark__text'), { yPercent: 95, letterSpacing: '0.06em', scale: 0.94 }, { yPercent: 0, letterSpacing: '-0.045em', scale: 1, ease: 'power3.out', duration: 1 }, 0);
}
