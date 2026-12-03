// Frame source interface used by the canvas player:
//   source.count            total frames
//   source.get(i)           best available image for frame i (nearest loaded one), or null
//   source.ready            promise resolved once frame 0 is decoded
//   source.onProgress(fn)   fn(loaded, total) as frames arrive
//
// createImageSequence loads frames in a coarse-to-fine order (every 16th, then 8th, 4th, 2nd, all),
// so the whole scroll range is scrubbable early and fills in detail as the network allows.

export function createImageSequence({ count, url, concurrency = 6 }) {
  const images = new Array(count).fill(null);
  const listeners = new Set();
  let loaded = 0;

  const order = [];
  const seen = new Set();
  for (let step = 16; step >= 1; step /= 2) {
    for (let i = 0; i < count; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
  }
  if (!seen.has(count - 1)) order.splice(1, 0, count - 1);

  const loadOne = (i) => new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = url(i + 1);
    const done = () => { images[i] = img; loaded++; listeners.forEach((fn) => fn(loaded, count)); resolve(); };
    img.decode().then(done, () => (img.complete && img.naturalWidth ? done() : resolve()));
  });

  const ready = loadOne(order.shift());
  ready.then(async () => {
    const queue = order.slice();
    const worker = async () => { while (queue.length) await loadOne(queue.shift()); };
    await Promise.all(Array.from({ length: concurrency }, worker));
  });

  function get(i) {
    i = Math.max(0, Math.min(count - 1, i));
    if (images[i]) return images[i];
    for (let d = 1; d < count; d++) {
      if (i - d >= 0 && images[i - d]) return images[i - d];
      if (i + d < count && images[i + d]) return images[i + d];
    }
    return null;
  }

  return { count, get, ready, onProgress: (fn) => listeners.add(fn), get loaded() { return loaded; } };
}
