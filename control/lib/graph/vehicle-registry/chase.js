// Shared by placed city vehicles, traffic takeovers and standalone loft rides.
// Keep this function self-contained: the browser's pool embeds its source.
export const CAB_VIEW = Object.freeze({ see: 23, clear: 0.35, back: 3.5, look: 0.6 });

export function cabView(size, base, V = { see: 23, clear: 0.35, back: 3.5, look: 0.6 }) {
  const L = size.length, H = size.height, W = size.width ?? 0;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  // Budget the rear face separately from the length. A short box van can
  // subtend a larger angle than a bus even when both clear the eye ray.
  const gap = Math.max(base.dist - L / 2, L / 2 + V.back, 1.08 * L, 3.6 * H, 2.7 * W);
  const dist = L / 2 + gap;
  // Clear both the near roof edge and the far edge, where the ray to
  // the road is lowest. Keep the roof below the centre of the view.
  const height = Math.max(base.height, (H + V.clear) * (1 + (L + gap) / V.see));
  const lookH = Math.max(base.lookH, H * V.look, H - 0.78);
  return { dist: r3(dist), height: r3(height), lookH: r3(lookH) };
}
