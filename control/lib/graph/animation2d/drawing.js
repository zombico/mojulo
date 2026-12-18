import { colourPass } from '../scene/vexar-baked.js';

// Straight-alpha artwork. Paint after the existing rim/backlight, before
// compositing. A held cel may appear in two shots with different directions.
export function drawCel(pixels, view, role = 'cast') {
  const pass = colourPass(view.vexar, role);
  if (pass) {
    const { data } = pixels;
    for (let i = 0; i < data.length; i += 4) if (data[i + 3]) pass(data, i);
  }
  return pixels;
}
export function drawSurface(ctx, view, role) {
  if (!view.vexar?.depiction) return;
  const { width, height } = ctx.canvas;
  ctx.putImageData(drawCel(ctx.getImageData(0, 0, width, height), view, role), 0, 0);
}
// Cache only immutable plates. Live drawings use drawCel on the working copy.
export function platePainter(createCanvas) {
  const cache = new WeakMap();
  return (source, view, role = 'room') => {
    if (!view.vexar?.depiction) return source;
    const key = JSON.stringify([view.vexar, role]);
    const prev = cache.get(source);
    if (prev?.key === key) return prev.canvas;
    const canvas = createCanvas(source.width, source.height),
      ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0);
    drawSurface(ctx, view, role);
    cache.set(source, { key, canvas });
    return canvas;
  };
}
