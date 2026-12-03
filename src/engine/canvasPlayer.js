// Draws frames from a frame source onto a canvas, cover-fit with a focal point.
// Redraws only when the frame (or the image backing it) changes, or on resize.

export function createCanvasPlayer(canvas, source, { focusX = 0.5, focusY = 0.5, maxDpr = 2 } = {}) {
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
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.drawImage(img, (w - dw) * focusX, (h - dh) * focusY, dw, dh);
  }

  // when a better frame for the current index arrives, show it
  source.onProgress(() => { if (current >= 0) draw(current); });
  window.addEventListener('resize', resize);
  resize();

  return { draw, resize, get frame() { return current; } };
}
