// Draws frames from a frame source onto a canvas, cover-fit with a focal point.
// Redraws only when the frame (or the image backing it) changes, or on resize.

// `area` (0-1): on portrait phones the wide frame fills only the top part of the canvas, so the house stays
// visible instead of being cropped to a thin strip; the rest is filled by stretching the frame's bottom edge
// (dark-graded by CSS) to give the text a calm background. 1 = plain cover-fit (desktop).
export function createCanvasPlayer(canvas, source, { focusX = 0.5, focusY = 0.5, maxDpr = 2, area = 1 } = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let current = -1, lastImg = null, w = 0, h = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    w = Math.round(canvas.clientWidth * dpr);
    h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.imageSmoothingQuality = 'high';
    lastImg = null;
    draw(current < 0 ? 0 : current);
  }

  function draw(index) {
    const img = source.get(index);
    if (!img || !w) return;
    if (index === current && img === lastImg) return;
    current = index; lastImg = img;
    const a = typeof area === 'function' ? area() : area; // re-read on resize (phone rotation)
    const bh = a < 1 ? Math.round(h * a) : h;
    const s = Math.max(w / img.naturalWidth, bh / img.naturalHeight);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    const dx = (w - dw) * focusX, dy = (bh - dh) * focusY;
    ctx.drawImage(img, dx, dy, dw, dh);
    if (bh < h) {
      // extend the last rows of the visible frame downwards
      const sx = -dx / s, sw = w / s, sy = (bh - dy) / s - 2;
      ctx.drawImage(img, sx, sy, sw, 2, 0, bh - 1, w, h - bh + 1);
    }
  }

  // when a better frame for the current index arrives, show it
  source.onProgress(() => { if (current >= 0) draw(current); });
  window.addEventListener('resize', resize);
  resize();

  return { draw, resize, get frame() { return current; } };
}
