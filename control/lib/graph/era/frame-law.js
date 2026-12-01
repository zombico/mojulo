/**
 * THE FRAME LAW — one rendered frame measured the way a person reads a look, and held to that look's bands. A MACHINE
 * gate: it measures, advises and stamps (`pass` or `warn`, with what was seen); it never refuses, and it never stands in
 * for the eyes gate, which is a person looking at the frame.
 *
 * Why: a look was judged by its recipe (its palette's laws, era/geocube-laws.js) and never by what the page drew. The
 * gap between the two is where a look is lost: a haze that turns the far land white, a sky a shade too violet, a frame
 * whose busiest band is at the camera's feet. The readings (all in OKLab: L 0–1, chroma C, hue in degrees):
 *
 *   value    the black point (L at the 0.5th percentile), the median, the top (the 99.5th): a high-key look lifts the
 *            first, holds the second in a band and reaches near white with a few hot things without clipping
 *   colour   the mean chroma; the darkest tenth's hue and chroma (the shade: a colour, never a grey); and in each material
 *            family (FRAME_LAW.families: the greens, the warm earths), its lit and its shade and the TURN between them: a
 *            stylised day turns a colour away from the sun's yellow as it falls into shade, and keeps its chroma
 *   sky      its share of the frame, and its colour at the frame's top where the sky fills it. A pixel is sky by colour
 *            (FRAME_LAW.sky: blue and light, or a little darker and well coloured; or a cloud, FRAME_LAW.cloud: near white with almost no colour), not by depth: the page hands out no depth here. A far range painted
 *            in the sky's own blue reads as sky, which is how the eye reads it too
 *   depth    from the frame's rows, for a camera that looks along the land (a chase, a vista): the land starts at the
 *            first row that is mostly not sky; the FAR band is the land's first rows, the NEAR band the frame's bottom.
 *            `dL` is far less near (a look that hazes toward white makes it large), `ratio` the near's chroma over the
 *            far's (air greys the far)
 *   detail   where the frame is busy: the mean |Laplacian| of L by fifth of the height, read at a common width with a
 *            light blur, so frames of any size and finish compare. `peak` is the busiest fifth, 1 at the top
 *
 *   frameReadings({ width, height, data, channels? })   an RGB or RGBA buffer → the readings (pure, deterministic)
 *   frameLaw(readings, { look?, shot? })                 → { look, shot, status, warned, laws: [{ law, ok, value, want, says }] }
 *   frameLawOf(image, opts)                              both at once: { readings, ...frameLaw }
 *   FRAME_LOOKS                                          the looks' bands; FRAME_SHOTS the shots a law knows
 *
 * A law that does not apply to the shot is left out, not passed: a close-up has no depth to read, a chase may have no
 * sky. Pure: no dice, no clock, no files.
 */

export const FRAME_LAW = Object.freeze({
  // a pixel is sky when it is blue (hue in this range), light and coloured
  // (light, or a little darker and well coloured: a far land greyed into a blue air at the land's value, L 0.65–0.74 at
  // chroma 0.03, stays land; a frame's low sky and its blue far hills, at chroma 0.05 and over, are its sky)
  sky: Object.freeze({ hue: Object.freeze([190, 290]), minL: 0.75, minC: 0.02, deepL: 0.6, deepC: 0.05 }),
  // and a cloud is sky: a near-white with almost no colour, short of the clip (a far land blown out by its haze reaches
  // the clip, and a painted cloud stops under it: the one is a fault the law must see, the other the sky)
  cloud: Object.freeze({ minL: 0.93, maxL: 0.985, maxC: 0.025 }),
  // a row is the land's once this share of it is not sky; the far band is this share of the height from there, the near
  // band this share at the bottom; no depth is read when the land starts lower than `lowest` of the height
  ground: 0.5, far: 0.15, near: 0.25, lowest: 0.8,
  // the sky's colour at the top is read over the top tenth, where at least `topSky` of it is sky
  top: 0.1, topSky: 0.25,
  // the material families a shade is read in (OKLab hue, the least chroma to belong) and the share of a family's own
  // pixels read as its lit and its shade (its lightest and its darkest); `away` is the turn a family's shade takes from
  // the sun's yellow: greens toward blue-green (+), warm earths toward red (−)
  families: Object.freeze({
    green: Object.freeze({ hue: Object.freeze([95, 170]), away: 1 }),
    warm: Object.freeze({ hue: Object.freeze([20, 80]), away: -1 }),
  }),
  family: Object.freeze({ minC: 0.04, ends: 0.15 }),
  // detail is read at this width (a frame narrower is read at its own)
  detailWidth: 640,
  // the value histogram's bins (percentiles are read off it)
  bins: 1024,
});

/** The shots a frame may be taken with: what the camera is for, so a law reads it fairly. */
export const FRAME_SHOTS = Object.freeze({
  chase: 'the play camera behind the hero, looking along the land',
  vista: 'a first look over the place, level or nearly',
  low: 'a low eye near the ground, looking along or a little up',
  close: 'a close shot of a figure: values and colour only',
});

/**
 * THE LOOKS' BANDS. `stylised-day`: measured off five reference frames of a current-generation mascot platformer (a
 * chase over a grass plateau, a valley vista, a desert ruin from the ground, a two-shot close-up; the fifth, a dusk, is
 * another look), 1201, with this module's own readings: every day frame passes its shot's laws. Starting points for
 * the eyes gate, not facts about any game.
 */
export const FRAME_LOOKS = Object.freeze({
  'stylised-day': Object.freeze({
    reads: 'a high-key stylised day: lifted, coloured darks, each colour turned away from the sun in its shade; the far held at the land\'s value and greyed by air; a light cyan sky; detail where the play is',
    value: Object.freeze({ floor: 0.35, median: Object.freeze([0.66, 0.82]), top: Object.freeze([0.95, 0.99]) }),
    chroma: Object.freeze([0.045, 0.12]),
    // (the shade's turn: the frames' greens turn +17° to +31° from lit to shade and their warm earths −24° to −40°, each
    // family's chroma held at 0.7 of its lit or over; a family read only where it is `share` of the frame or more)
    shade: Object.freeze({ minC: 0.025, turn: 15, hold: 0.65, share: 0.05 }),
    sky: Object.freeze({
      top: Object.freeze({ L: Object.freeze([0.76, 0.86]), hue: Object.freeze([212, 242]) }),
      share: Object.freeze({ chase: Object.freeze([0, 0.35]), vista: Object.freeze([0.3, 0.55]), low: Object.freeze([0, 0.45]) }),
    }),
    // (the far's greying by shot: a chase looks along the land to air (its reference ×4.2), a vista's far band holds its
    // middle ground too (×1.5))
    depth: Object.freeze({ dL: 0.06, ratio: Object.freeze({ chase: 2.5, vista: 1.3 }) }),
    detail: Object.freeze({ peak: Object.freeze([2, 4]), shots: Object.freeze(['chase', 'vista']) }),
  }),
});

const LIN = (() => { const t = new Float64Array(256); for (let i = 0; i < 256; i++) { const x = i / 255; t[i] = x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; } return t; })();
const r3 = (v) => Math.round(v * 1000) / 1000;
const hueOf = (a, b) => ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
const inHue = (h, [lo, hi]) => (lo <= hi ? h >= lo && h <= hi : h >= lo || h <= hi);
const inBand = (v, [lo, hi]) => v >= lo && v <= hi;

/**
 * An RGB or RGBA buffer → the frame's readings.
 * @param {{ width: number, height: number, data: Uint8Array|Uint8ClampedArray|Buffer, channels?: 3|4 }} image
 */
export function frameReadings({ width, height, data, channels = 4 }) {
  const n = width * height;
  if (!(Number.isInteger(width) && width > 0 && Number.isInteger(height) && height > 0)) throw new Error('frameReadings: width and height are whole numbers above 0');
  if (channels !== 3 && channels !== 4) throw new Error('frameReadings: channels is 3 (rgb) or 4 (rgba)');
  if (!data || data.length < n * channels) throw new Error(`frameReadings: data holds width × height × ${channels} bytes`);
  const S = FRAME_LAW.sky, CL = FRAME_LAW.cloud, B = FRAME_LAW.bins;
  const L = new Float32Array(n), A = new Float32Array(n), Bv = new Float32Array(n), sky = new Uint8Array(n), hist = new Uint32Array(B);
  let sumC = 0, skyN = 0;
  for (let i = 0; i < n; i++) {
    const o = i * channels, r = LIN[data[o]], g = LIN[data[o + 1]], b = LIN[data[o + 2]];
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const Lp = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, ap = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, bp = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    const C = Math.hypot(ap, bp);
    L[i] = Lp; A[i] = ap; Bv[i] = bp; sumC += C;
    hist[Math.max(0, Math.min(B - 1, Math.floor(Lp * B)))]++;
    if ((((Lp >= S.minL && C >= S.minC) || (Lp >= S.deepL && C >= S.deepC)) && inHue(hueOf(ap, bp), S.hue)) || (Lp >= CL.minL && Lp <= CL.maxL && C <= CL.maxC)) { sky[i] = 1; skyN++; }
  }
  const pct = (p) => { const want = p * n; let acc = 0; for (let k = 0; k < B; k++) { acc += hist[k]; if (acc >= want) return (k + 0.5) / B; } return 1; };
  // the darkest tenth: every pixel at or under the 10th percentile's bin
  const p10 = pct(0.1);
  let dA = 0, dB = 0, dC = 0, dN = 0;
  for (let i = 0; i < n; i++) if (L[i] <= p10) { dA += A[i]; dB += Bv[i]; dC += Math.hypot(A[i], Bv[i]); dN++; }
  // the sky's colour over the top tenth, where it fills enough of it
  const topRows = Math.max(1, Math.round(height * FRAME_LAW.top));
  let tL = 0, tA = 0, tB = 0, tN = 0;
  for (let i = 0; i < topRows * width; i++) if (sky[i]) { tL += L[i]; tA += A[i]; tB += Bv[i]; tN++; }
  const top = tN >= FRAME_LAW.topSky * topRows * width ? { L: r3(tL / tN), C: r3(Math.hypot(tA / tN, tB / tN)), hue: Math.round(hueOf(tA, tB)) } : null;
  // each material family's lit and shade: its lightest and its darkest share of its own pixels, and the turn between
  const families = {};
  for (const [name, F] of Object.entries(FRAME_LAW.families)) {
    const hb = new Uint32Array(B); let k = 0;
    for (let i = 0; i < n; i++) { const C = Math.hypot(A[i], Bv[i]); if (C >= FRAME_LAW.family.minC && inHue(hueOf(A[i], Bv[i]), F.hue)) { hb[Math.max(0, Math.min(B - 1, Math.floor(L[i] * B)))]++; k++; } }
    if (!k) continue;
    // (the ends by their bins' edges: the shade every pixel up to the top of its bin, the lit from the bottom of its own)
    const bin = (p) => { const want = p * k; let acc = 0; for (let j = 0; j < B; j++) { acc += hb[j]; if (acc >= want) return j; } return B - 1; };
    const lo = (bin(FRAME_LAW.family.ends) + 1) / B, hi = bin(1 - FRAME_LAW.family.ends) / B, end = () => ({ a: 0, b: 0, c: 0, l: 0, n: 0 }), D = end(), Li = end();
    for (let i = 0; i < n; i++) {
      const C = Math.hypot(A[i], Bv[i]);
      if (C < FRAME_LAW.family.minC || !inHue(hueOf(A[i], Bv[i]), F.hue)) continue;
      const e = L[i] <= lo ? D : L[i] >= hi ? Li : null;
      if (e) { e.a += A[i]; e.b += Bv[i]; e.c += C; e.l += L[i]; e.n++; }
    }
    if (!D.n || !Li.n) continue;
    const read = (e) => ({ L: r3(e.l / e.n), C: r3(e.c / e.n), hue: Math.round(hueOf(e.a, e.b)) }), lit = read(Li), shade = read(D);
    families[name] = { share: r3(k / n), lit, shade, turn: ((shade.hue - lit.hue + 540) % 360) - 180, hold: r3(shade.C / Math.max(1e-3, lit.C)) };
  }
  return {
    size: [width, height],
    value: { floor: r3(pct(0.005)), median: r3(pct(0.5)), top: r3(pct(0.995)) },
    chroma: r3(sumC / n),
    shade: { hue: Math.round(hueOf(dA, dB)), C: r3(dC / Math.max(1, dN)), families },
    sky: { share: r3(skyN / n), top },
    depth: depthOf(L, A, Bv, sky, width, height),
    detail: detailOf(L, width, height),
  };
}

// the land's far band against the frame's near band, by rows (FRAME_LAW.ground, far, near)
function depthOf(L, A, Bv, sky, W, H) {
  let h0 = -1;
  for (let y = 0; y < H && h0 < 0; y++) { let land = 0; for (let x = 0; x < W; x++) land += 1 - sky[y * W + x]; if (land >= FRAME_LAW.ground * W) h0 = y; }
  if (h0 < 0 || h0 > FRAME_LAW.lowest * H) return null;
  const band = (y0, y1) => {
    let sL = 0, sC = 0, sA = 0, sB = 0, k = 0;
    for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (sky[i]) continue; sL += L[i]; sC += Math.hypot(A[i], Bv[i]); sA += A[i]; sB += Bv[i]; k++; }
    return k ? { L: sL / k, C: sC / k, hue: hueOf(sA, sB) } : null;
  };
  const far = band(h0, Math.min(H, h0 + Math.max(1, Math.round(FRAME_LAW.far * H)))), near = band(Math.max(h0, H - Math.max(1, Math.round(FRAME_LAW.near * H))), H);
  if (!far || !near) return null;
  return {
    land: r3(h0 / H),
    far: { L: r3(far.L), C: r3(far.C), hue: Math.round(far.hue) },
    near: { L: r3(near.L), C: r3(near.C), hue: Math.round(near.hue) },
    dL: r3(far.L - near.L), ratio: r3(near.C / Math.max(1e-3, far.C)),
  };
}

// where the frame is busy: L averaged down to the common width, blurred [1 2 1], its |Laplacian| by fifth of the height
function detailOf(L, W, H) {
  const w = Math.min(W, FRAME_LAW.detailWidth), h = Math.max(5, Math.round((H * w) / W));
  const D = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor((y * H) / h), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * H) / h));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor((x * W) / w), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * W) / w));
      let s = 0; for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) s += L[yy * W + xx];
      D[y * w + x] = s / ((y1 - y0) * (x1 - x0));
    }
  }
  const T = new Float32Array(w * h), U = new Float32Array(w * h), at = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) T[y * w + x] = (D[y * w + at(x - 1, 0, w - 1)] + 2 * D[y * w + x] + D[y * w + at(x + 1, 0, w - 1)]) / 4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) U[y * w + x] = (T[at(y - 1, 0, h - 1) * w + x] + 2 * T[y * w + x] + T[at(y + 1, 0, h - 1) * w + x]) / 4;
  const sums = [0, 0, 0, 0, 0], counts = [0, 0, 0, 0, 0];
  for (let y = 1; y < h - 1; y++) {
    const f = Math.min(4, Math.floor(((y - 1) * 5) / (h - 2)));
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      sums[f] += Math.abs(4 * U[i] - U[i - 1] - U[i + 1] - U[i - w] - U[i + w]); counts[f]++;
    }
  }
  const fifths = sums.map((s, k) => r3((s / Math.max(1, counts[k])) * 1000));
  let peak = 0; for (let k = 1; k < 5; k++) if (fifths[k] > fifths[peak]) peak = k;
  return { fifths, total: r3(fifths.reduce((a, b) => a + b, 0) / 5), peak: peak + 1 };
}

const bandSays = (v, [lo, hi]) => (v < lo ? `${v} is under ${lo}` : v > hi ? `${v} is over ${hi}` : `${v} is within ${lo}–${hi}`);

/**
 * The readings held to a look's bands, for the shot the frame was taken with.
 * → { look, shot, status: 'pass' | 'warn', warned, laws: [{ law, ok, value, want, says }] }
 */
export function frameLaw(readings, { look = 'stylised-day', shot = 'chase' } = {}) {
  const K = FRAME_LOOKS[look];
  if (!K) throw new Error(`frameLaw: look '${look}' is not a frame look (${Object.keys(FRAME_LOOKS).join(', ')})`);
  if (!FRAME_SHOTS[shot]) throw new Error(`frameLaw: shot '${shot}' is not a shot (${Object.keys(FRAME_SHOTS).join(', ')}): what the camera is for`);
  const R = readings, laws = [];
  const law = (id, ok, value, want, says) => laws.push({ law: id, ok, value, want, says });
  const V = K.value;
  law('black-point', R.value.floor >= V.floor, R.value.floor, `≥ ${V.floor}`,
    R.value.floor >= V.floor ? 'the darks are lifted' : `the darkest pixels fall to ${R.value.floor}: the look keeps its darks at ${V.floor} or over`);
  law('value-median', inBand(R.value.median, V.median), R.value.median, V.median.join('–'), `the frame's middle value: ${bandSays(R.value.median, V.median)}`);
  law('highlights', inBand(R.value.top, V.top), R.value.top, V.top.join('–'),
    R.value.top < V.top[0] ? `nothing reaches near white (${R.value.top}): no hot accent, no glint` : R.value.top > V.top[1] ? `the top is clipped (${R.value.top}): a wide area at white` : 'a few hot things near white, none clipped');
  law('chroma', inBand(R.chroma, K.chroma), R.chroma, K.chroma.join('–'), `the frame's mean colour: ${bandSays(R.chroma, K.chroma)}`);
  law('shade-is-colour', R.shade.C >= K.shade.minC, R.shade.C, `≥ ${K.shade.minC}`,
    R.shade.C >= K.shade.minC ? 'the darkest tenth carries colour' : `the darkest tenth is near grey (C ${R.shade.C})`);
  // (each material family seen enough: its shade turned away from the sun's yellow, its colour held)
  for (const [name, Fm] of Object.entries(R.shade.families || {})) {
    if (Fm.share < K.shade.share) continue;
    const away = FRAME_LAW.families[name].away, turned = Fm.turn * away, ok = turned >= K.shade.turn && Fm.hold >= K.shade.hold;
    const dir = away > 0 ? 'toward blue-green' : 'toward red';
    law('shade-turns', ok, { family: name, turn: Fm.turn, hold: Fm.hold }, `${name}: ${away > 0 ? '+' : '−'}${K.shade.turn}° or more, chroma held ${K.shade.hold}`,
      ok ? `the ${name}s turn ${Fm.turn > 0 ? '+' : ''}${Fm.turn}° ${dir} in shade, their colour held`
        : turned < K.shade.turn ? `the ${name}s turn ${Fm.turn > 0 ? '+' : ''}${Fm.turn}° from lit to shade: the look turns a ${name} ${dir} by ${K.shade.turn}° or more`
          : `the ${name}s lose their colour in shade (×${Fm.hold}): the look holds it at ×${K.shade.hold} or more`);
  }
  const share = K.sky.share[shot];
  if (share) law('sky-share', inBand(R.sky.share, share), R.sky.share, share.join('–'), `the sky's share of a ${shot} frame: ${bandSays(R.sky.share, share)}`);
  if (R.sky.top && shot !== 'close') {
    const T = K.sky.top, ok = inBand(R.sky.top.L, T.L) && inHue(R.sky.top.hue, T.hue);
    law('sky-top', ok, { L: R.sky.top.L, hue: R.sky.top.hue }, `L ${T.L.join('–')}, hue ${T.hue.join('–')}`,
      ok ? 'a light sky in the look\'s blue' : `the sky at the top is L ${R.sky.top.L} at hue ${R.sky.top.hue} (the look's: L ${T.L.join('–')}, hue ${T.hue.join('–')})`);
  }
  if (K.depth.ratio[shot] !== undefined && R.depth) {
    const D = R.depth, ratio = K.depth.ratio[shot];
    law('far-holds-value', Math.abs(D.dL) <= K.depth.dL, D.dL, `within ±${K.depth.dL}`,
      Math.abs(D.dL) <= K.depth.dL ? 'the far land keeps the near land\'s value' : D.dL > 0 ? `the far land is ${D.dL} lighter than the near: the air turns it pale, where the look greys it at the land's value` : `the far land is ${-D.dL} darker than the near`);
    law('far-greys', D.ratio >= ratio, D.ratio, `≥ ${ratio}`,
      D.ratio >= ratio ? 'the air greys the far land' : `the far land is nearly as coloured as the near (×${D.ratio}): too little air between them, where a ${shot} wants ×${ratio}`);
  }
  if (K.detail.shots.includes(shot)) {
    const P = K.detail.peak, ok = inBand(R.detail.peak, P);
    law('detail-in-the-middle', ok, R.detail.peak, `fifth ${P.join('–')}`,
      ok ? 'the frame is busiest where the play is' : R.detail.peak > P[1] ? 'the frame is busiest at the camera\'s feet' : 'the frame is busiest at its top');
  }
  const warned = laws.filter((l) => !l.ok).length;
  return { look, shot, status: warned ? 'warn' : 'pass', warned, laws };
}

/** Readings and the law at once. */
export function frameLawOf(image, opts) {
  const readings = frameReadings(image);
  return { readings, ...frameLaw(readings, opts) };
}
