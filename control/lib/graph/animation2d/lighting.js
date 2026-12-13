// Signed source direction in screen space for rim, normalized source coordinates for backlight.
// Input is straight RGBA. Read only silhouette alpha while updating colour in place.
export function checkLight(light) {
  const pair = (v) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite);
  if (
    !light ||
    !['rim', 'back'].includes(light.mode) ||
    !pair(light.from) ||
    (light.to !== undefined && !pair(light.to)) ||
    (light.mode === 'rim' && [light.from, light.to].some((p) => p && Math.hypot(...p) === 0)) ||
    (light.color !== undefined && (typeof light.color !== 'string' || !/^#[a-fA-F0-9]{6}$/.test(light.color))) ||
    !Number.isInteger(light.width ?? 4) ||
    (light.width ?? 4) < 1 ||
    (light.width ?? 4) > 64 ||
    ![light.strength ?? 1, light.fill ?? 0.38].every((n) => Number.isFinite(n) && n >= 0 && n <= 1) ||
    !Number.isFinite(light.radius ?? 0.55) ||
    (light.radius ?? 0.55) <= 0
  )
    throw Error('Invalid cel light');
}
export function lightAt(shot, frame) {
  if (!shot.light) return;
  const { from, to = from, ...rest } = shot.light;
  const t = (frame - shot.start) / Math.max(1, shot.end - shot.start - 1);
  if (rest.mode === 'rim' && t > 0 && t < 1) {
    const a = Math.atan2(from[1], from[0]),
      delta = Math.atan2(to[1], to[0]) - a,
      angle = a + t * Math.atan2(Math.sin(delta), Math.cos(delta));
    return { ...rest, from: [Math.cos(angle), Math.sin(angle)] };
  }
  return { ...rest, from: from.map((x, i) => x + (to[i] - x) * t) };
}

// Form visibility may be sampled at each cel pixel or supplied as one scalar.
// accent is an optional one-byte-per-pixel painted material mask.
export function lightCel(pixels, light, { visible = 1, accent } = {}) {
  if (!light) return pixels;
  checkLight(light);
  const { width: w, height: h, data } = pixels;
  if (data.length !== w * h * 4 || (accent && accent.length !== w * h)) throw Error('Cel mask size mismatch');
  const {
    mode,
    from: [x, y],
    width: r = 4,
    strength = 1,
    fill = 0.38,
    radius = 0.55,
    color = '#ffca71',
  } = light;
  const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const back = mode === 'back',
    len = Math.hypot(x, y) || 1;
  const dx = Math.round((r * x) / len),
    dy = Math.round((r * y) / len);
  const range = radius * Math.max(w, h),
    reach = 1 / (range * range);
  // A cropped canvas edge is not a rim.
  function alpha(u, v) {
    return data[4 * (Math.min(h - 1, Math.max(0, v)) * w + Math.min(w - 1, Math.max(0, u))) + 3];
  }
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const idx = j * w + i,
        k = idx * 4,
        a = data[k + 3];
      if (!a) continue;
      const exposure = typeof visible === 'function' ? visible(i + 0.5, j + 0.5) : visible;
      const distance2 = (i - x * w) ** 2 + (j - y * h) ** 2;
      const falloff = back ? Math.max(0, 1 - distance2 * reach) : 1;
      const edge = back
        ? Math.min(
            alpha(i - r, j),
            alpha(i + r, j),
            alpha(i, j - r),
            alpha(i, j + r),
            alpha(i - r, j - r),
            alpha(i + r, j - r),
            alpha(i - r, j + r),
            alpha(i + r, j + r),
          )
        : alpha(i + dx, j + dy);
      const amount =
        Math.max(0, Math.min(1, exposure)) *
        strength *
        falloff *
        Math.max(0, (a - edge) / a, ((accent?.[idx] ?? 0) / 255) * 0.6);
      for (let c = 0; c < 3; c++) {
        const base = data[k + c] * (back ? fill : 1);
        data[k + c] = base + (rgb[c] - base) * amount;
      }
    }
  return pixels;
}
