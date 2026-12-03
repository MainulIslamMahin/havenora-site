// Central site configuration. Swap assets here; sections read from this file.

// Public-folder URL prefix: '/' in dev, './' in the build, so the site works at a domain root
// and under a GitHub Pages project path (username.github.io/repo/) alike.
export const asset = (p) => import.meta.env.BASE_URL + p;

export const BRAND = {
  name: 'Havenora',
  tagline: 'Find Your Place. Build Your Future.',
  logoLight: asset('brand/logo-light.png'),
  logoDark: asset('brand/logo-dark.png'),
  logoFull: asset('brand/logo-full-light.png'),
};

// Scroll story frame sequence. Replace the files in public/frames/story(-m)/
// with your own frames (0001.webp ... NNNN.webp) and update `count`.
export const STORY = {
  count: 180,
  desktop: (i) => asset(`frames/story/${String(i).padStart(4, '0')}.webp`),
  // Portrait phones crop the centre of a 16:9 frame, so they need the full-size set too.
  // story-m (960px) stays available for small landscape screens or very slow networks.
  mobile: (i) => asset(`frames/story/${String(i).padStart(4, '0')}.webp`),
  mobileBreakpoint: 820,
  scrollViewports: 6, // scroll distance of the pinned story, in screen heights
};

// "HOME" mask section
export const MASK = {
  word: 'HOME',
  image: asset('images/mask.webp'),
  zoomIndex: 1,     // which letter the camera flies through (1 = the O)
  strokeAt: 0.13,   // point across that letter's width to zoom into (its left stroke)
  zoomScale: 70,
  scrollViewports: 2.6,
};

export const IMAGES = {
  mask: asset('images/mask.webp'),
  keys: asset('images/keys.webp'),
  stats: asset('images/stats.webp'),
};
