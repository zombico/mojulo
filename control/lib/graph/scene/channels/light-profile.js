// Page-level setting shared with GeoCube. Zero remains soft. Keep the samples
// independent of particle identity, emission count and simulation time.
export function lightFineness(search = globalThis.location?.search ?? '') {
  const value = parseFloat(new URLSearchParams(search).get('fineness'));
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) :
    (typeof __mojParticles !== 'undefined' ? __mojParticles.fineness : .8);
}

// Radius is normalized to the billboard. Even the broadest skirt has a
// zero-value, zero-slope boundary so overlapping quads never show a seam.
export function lightFalloff(r, fine, dust = false) {
  const d = r * r;
  if (d >= 1) return 0;
  const edge = (1 - d) ** 2;
  if (dust) return edge * (.64 * Math.exp(-4 * d) + .36 * Math.exp(-(1 + 6 * fine) * d));
  return edge * (.57 * Math.exp(-(36 + 50 * fine) * d) +
    .29 * Math.exp(-12 * d) + .14 * Math.exp(-2 * d));
}

export function lightMap(T, fine, dust, falloff) {
  const size = 32 + Math.round(fine * 6) * 16;
  const pixels = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const r = Math.hypot(2 * (i + .5) / size - 1, 2 * (j + .5) / size - 1);
    const k = 4 * (j * size + i);
    pixels[k] = pixels[k+1] = pixels[k+2] = 255;
    pixels[k+3] = Math.round(255 * falloff(r, fine, dust));
  }
  const texture = new T.DataTexture(pixels, size, size);
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = texture.needsUpdate = true;
  return texture;
}

export const fineSource = '(' + lightFineness.toString() + ')()';
export function lightMapSource(dust = false) {
  const key = dust ? '__mojDustMap' : '__mojLightMap';
  return '(window.' + key + ' ??= (' + lightMap.toString() + ')(THREE,' +
    fineSource + ',' + dust + ',' + lightFalloff.toString() + '))';
}
