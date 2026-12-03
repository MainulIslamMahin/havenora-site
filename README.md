# Havenora: scroll-animated landing page

**Find Your Place. Build Your Future.**

A luxury real-estate landing page built with Vite, plain JavaScript, GSAP ScrollTrigger and Lenis.
Scrolling plays one continuous story: a blueprint draws itself, the house rises, the lights come on and
the camera walks inside. Then come a HOME text-mask transition, a 3D category carousel, odometer stats
and an enquiry form.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production files in dist/ (static, host anywhere)
npm run preview    # serve the production build locally
```

## Page sections

| # | Section | File |
|---|---|---|
| 01–05 | Pinned canvas story with chapter text + progress bar | `src/sections/story.js`, `chapters.js` |
| — | HOME text mask, zooming through the O | `src/sections/mask.js` |
| 06 | Your place, ready (key facts) | `src/sections/keys.js` |
| 07 | What we offer: 3D horizontal carousel | `src/sections/offer.js` |
| 08 | About: stats with odometer counters | `src/sections/stats.js` |
| 09 | Start yours: enquiry form, footer, wordmark | `src/sections/footer.js` |

## Edit content (no code changes needed)

| What | File |
|---|---|
| Story chapter text and timing | `src/data/chapters.js` |
| Property categories, key facts | `src/data/categories.js` |
| Stats and "since" year (**placeholders**) | `src/data/stats.js` |
| Phone, email, address, social (**placeholders**) | `src/data/contact.js` |
| Frame count, mask word, image paths, scroll lengths | `src/config.js` |

## Swap in real visuals

The still images in `public/images/` are photo-real. The scroll-story frames in `public/frames/` are still
Three.js renders (placeholders). To replace any of them:

1. Follow `AI-PROMPTS.md` to generate the story video clips and still images.
2. Put them in `tools/incoming/` (`story-1.mp4` … `story-5.mp4` or `story.mp4`, plus `keys.jpg`,
   `mask.jpg`, `stats.jpg`, `residential.jpg`, `land.jpg`, `apartments.jpg`, `flats.jpg`, `commercial.jpg`).
3. Run:

```bash
npm run frames     # video -> public/frames/story (+ story-m), updates the frame count
npm run photos     # stills -> public/images/*.webp
```

After a new video, re-time the chapters in `src/data/chapters.js` (`at: [in, out]`) to match its stages.

## Deploy (GitHub Pages)

The build uses a relative base (`base: './'` in `vite.config.js`), so the same `dist/` works at a domain
root, a GitHub Pages project URL (`username.github.io/repo/`) or a subfolder. Asset paths in JavaScript go
through `asset()` in `src/config.js` for the same reason.

`.github/workflows/deploy.yml` builds and publishes on every push to `main`. One-time setup: repository
**Settings > Pages > Source: GitHub Actions**.

## Enquiry form

The form validates in the browser and logs to the console only. Connect it to email, a CRM or an API
in `submit()` in `src/sections/footer.js`.

## Tools

| Command | What it does |
|---|---|
| `npm run logo` | Rebuilds `public/brand/*` from `tools/logo-source.png` |
| `npm run render -- --preview` | Re-renders placeholder frames/stills with the Three.js scene (`tools/render/`) |
| `node tools/shot.mjs --at=0,0.5,1` | Screenshots the page at scroll positions |
| `node tools/perf.mjs` | Measures scroll frame times |

## Notes

- Visitors who ask their system for reduced motion get static frames and no pinning or smooth scroll.
- The story frames total about 8 MB at 1600 px. They load coarse-to-fine, so scrubbing works early.
- Lighthouse (production build): desktop 100 / 100 / 100 / 100; mobile 91 / 100 / 100 / 100
  (performance / accessibility / best practices / SEO).
