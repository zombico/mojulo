// Connected white regions on one opaque ink page. Registration stays in source pixels.
// Close small gaps for segmentation only. Always paint with the original ink coverage.
export function inkRegions({ width: w, height: h, data }, { threshold = 138, close = false } = {}) {
  if (
    !Number.isSafeInteger(w) ||
    !Number.isSafeInteger(h) ||
    w < 1 ||
    h < 1 ||
    data?.length !== 4 * w * h ||
    !Number.isInteger(threshold) ||
    threshold < 1 ||
    threshold > 254
  )
    throw Error('Invalid ink page');
  const n = w * h,
    ids = new Uint32Array(n),
    q = new Uint32Array(n),
    paper = new Uint8Array(n),
    regions = [null],
    alpha = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (data[4 * i + 3] !== 255) throw Error('Use opaque ink on white');
    paper[i] = data[i * 4] >= threshold ? 1 : 0;
  }
  const visit = (i, id, end) => {
    if (paper[i] && !ids[i]) {
      ids[i] = id;
      q[end++] = i;
    }
    return end;
  };
  if (close) {
    const src = paper.slice();
    for (let i = 0; i < n; i++)
      if (
        (i % w && !src[i - 1]) ||
        (i % w < w - 1 && !src[i + 1]) ||
        (i >= w && !src[i - w]) ||
        (i < n - w && !src[i + w])
      )
        paper[i] = 0;
  }
  for (let i = 0; i < n; i++) {
    if (!paper[i] || ids[i]) continue;
    const id = regions.length;
    let j = 0,
      end = visit(i, id, 0),
      exterior = false;
    while (j < end) {
      const p = q[j++],
        x = p % w;
      if (!x || x === w - 1 || p < w || p >= n - w) exterior = true;
      if (x) end = visit(p - 1, id, end);
      if (x < w - 1) end = visit(p + 1, id, end);
      if (p >= w) end = visit(p - w, id, end);
      if (p < n - w) end = visit(p + w, id, end);
    }
    regions.push({ exterior, area: end });
  }
  if (close) {
    const a = ids.slice();
    for (let i = 0; i < n; i++)
      if (!ids[i] && data[i * 4] >= threshold)
        ids[i] = (i % w && a[i - 1]) || (i % w < w - 1 && a[i + 1]) || a[i - w] || a[i + w] || 0;
  }
  for (let i = 0; i < n; i++) alpha[i] = regions[ids[i]]?.exterior ? 0 : 255;
  return { width: w, height: h, ids, regions, alpha };
}

// The caller assigns a material to each region and supplies the art-directed shadow matte.
export function paintInk(page, map, materials, palette, shadow) {
  if (page.width !== map.width || page.height !== map.height || (shadow && shadow.length !== map.ids.length))
    throw Error('Registration mismatch');
  const data = new Uint8ClampedArray(page.data.length);
  for (let i = 0; i < map.ids.length; i++) {
    if (!map.alpha[i]) continue;
    const id = map.ids[i],
      color = id ? palette[materials[id]] : null;
    if (id && !color) throw Error('Unpainted region ' + id);
    const s = (shadow?.[i] ?? 0) / 255;
    if (color)
      for (let c = 0; c < 3; c++)
        data[4 * i + c] = (page.data[4 * i] / 255) * ((1 - s) * color[0][c] + s * color[1][c]);
    data[4 * i + 3] = map.alpha[i];
  }
  return { width: page.width, height: page.height, data };
}
