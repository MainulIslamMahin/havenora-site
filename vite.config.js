import { defineConfig } from 'vite';

// Preload the two Latin font files the hero heading uses, so the text paints in its real font early
// instead of swapping late (a late swap repaints the heading and pushes back LCP on mobile).
const HERO_FONTS = [/instrument-serif-latin-400-italic-[\w-]+\.woff2$/, /instrument-serif-latin-400-normal-[\w-]+\.woff2$/, /inter-latin-wght-normal-[\w-]+\.woff2$/];
const preloadHeroFonts = () => ({
  name: 'preload-hero-fonts',
  apply: 'build',
  transformIndexHtml(html, ctx) {
    const files = Object.keys(ctx.bundle || {}).filter((f) => HERO_FONTS.some((re) => re.test(f)));
    return files.map((f) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `./${f}`, crossorigin: '' }, injectTo: 'head-prepend' }));
  },
});

export default defineConfig({
  // relative base: the build runs at any path (GitHub Pages project site, custom domain, subfolder)
  base: './',
  plugins: [preloadHeroFonts()],
  server: { port: 5173 },
  build: { target: 'es2020', assetsInlineLimit: 0 },
});
