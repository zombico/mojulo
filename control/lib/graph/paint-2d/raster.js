// Scanline fill at sample centres, nonzero winding. Coverage is binary: a form plate is
// supersampled and resolved after it is lit, so an edge is averaged as light, not as matter.
export function fillPolygon(points, w, h, span) {
  const n = points.length;
  if (n < 3) return;
  let top = Infinity, bottom = -Infinity;
  for (const p of points) { if (p[1] < top) top = p[1]; if (p[1] > bottom) bottom = p[1]; }
  const first = Math.max(0, Math.ceil(top - .5)), last = Math.min(h - 1, Math.floor(bottom - .5));
  const xs = [], dirs = [], order = [];
  for (let y = first; y <= last; y++) {
    const cy = y + .5;
    xs.length = dirs.length = order.length = 0;
    for (let i = 0; i < n; i++) {
      const a = points[i], b = points[(i + 1) % n];
      if ((a[1] <= cy) === (b[1] <= cy)) continue;
      order.push(xs.length);
      xs.push(a[0] + (cy - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      dirs.push(b[1] > a[1] ? 1 : -1);
    }
    order.sort((p, q) => xs[p] - xs[q] || p - q);
    let wind = 0;
    for (let i = 0; i < order.length - 1; i++) {
      wind += dirs[order[i]];
      if (!wind) continue;
      const from = Math.max(0, Math.ceil(xs[order[i]] - .5)), to = Math.min(w - 1, Math.floor(xs[order[i + 1]] - .5));
      if (to >= from) span(y, from, to);
    }
  }
}
