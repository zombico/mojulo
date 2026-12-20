// Light for a form plate (form.js). One source, the air it crosses and the ground it lands on
// decide every colour in the picture: the sun's colour and the sky's follow from the sun's height,
// a face is lit by how it turns, a shadow is what stands between a point and the sun, distance is
// air, water is a mirror. Art-directed coefficients on physical shapes, not a measured atmosphere.
// Pure and deterministic: no dice in the light itself; the only noise is a hashed ripple and tooth.
import { SKY, GROUND, WATER } from './form.js';

const TAU = [0.0464, 0.108, 0.265];            // Rayleigh vertical optical depth at red, green, blue
const HAZE = [0.05, 0.055, 0.06];              // grey aerosol, times turbidity
const OZONE = [0.022, 0.042, 0.005];            // ozone takes orange and green from a long path: why a twilight sky stays blue overhead
const SCALE_HEIGHT = 8000;                     // metres of air the vertical depth stands for
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const luma = (r, g, b) => .2126 * r + .7152 * g + .0722 * b;
// Kasten and Young's relative air mass: about 1 overhead, about 38 at the horizon.
const airmass = s => { const el = Math.asin(clamp(s, 0, 1)) * 180 / Math.PI; return 1 / (Math.max(s, 0) + .50572 * (el + 6.07995) ** -1.6364); };
const forward = (c, g) => (1 - g * g) / (4 * Math.PI * (1 + g * g - 2 * g * c) ** 1.5);
// An integer hash: the same sample gets the same number on every engine.
const hash = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 2246822519); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function ripple(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b - .5;
}

// A light is where the source stands and how strong it is. `at` puts it in the picture; `az`, `el`
// put it anywhere (az 0 straight ahead, 90 to the right, 180 behind the eye; el above the horizon).
export function readLight(scene, { at, az, el, power = 1, turbidity = 1, tint = [1, 1, 1], disc = at ? 2.2 : 0, soft = .7 } = {}) {
  let L;
  if (at) L = unit([(at[0] - scene.w / 2) / scene.focal, (scene.horizon - at[1]) / scene.focal, 1]);
  else if (Number.isFinite(az) && Number.isFinite(el)) {
    const a = az * Math.PI / 180, e = el * Math.PI / 180;
    L = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
  }
  if (!L || !(L[1] > 0) || !(power > 0) || !(turbidity >= 0) || tint.length !== 3) throw Error('light: a light takes at [x, y] above the horizon or az and el, a power and a turbidity');
  const ms = airmass(L[1]), haze = HAZE.map(h => h * turbidity);
  // What is left of the beam after its slant through the air: red survives a low sun, blue does not.
  const sun = TAU.map((t, c) => power * tint[c] * Math.exp(-(t + haze[c] + OZONE[c]) * ms));
  function sky(v, out) {
    const up = Math.max(v[1], 0), mv = airmass(up), c = dot(v, L), low = (1 - up) ** 6;
    const lobe = .6 * forward(c, .78) + .4 * forward(c, .35);
    for (let k = 0; k < 3; k++) {
      // Air along the view scatters the beam towards the eye; the beam reached that air already
      // reddened, the more so for a low ray, which rides the same long path as the sun.
      const air = (1 - Math.exp(-TAU[k] * mv)) * Math.exp(-ms * (TAU[k] * (.08 + .9 * low) + OZONE[k] * .6)) * .15 * (1 + c * c);
      const dust = (1 - Math.exp(-haze[k] * mv)) * Math.exp(-ms * ((TAU[k] + haze[k]) * (.3 + .6 * low) + OZONE[k] * .6)) * lobe;
      // Light scattered more than once: the sky lights its own air, mostly in blue.
      out[k] = power * tint[k] * (air + dust + .03 * (1 - Math.exp(-TAU[k] * mv)) * Math.exp(-TAU[k] * ms * .1));
    }
    return out;
  }
  return { L, sun, sky, haze, disc: disc * Math.PI / 180, soft: soft * Math.PI / 180, elevation: Math.asin(L[1]) * 180 / Math.PI };
}

// Irradiance from everything but the sun: the sky above and the lit ground below, kept on six axes.
function surround(light, groundAlbedo, shade) {
  const n = 800, axes = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const dirs = [], rad = new Float32Array(3 * n), tmp = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963229728653;
    dirs.push([r * Math.cos(a), y, r * Math.sin(a)]);
  }
  const up = [0, 0, 0];
  for (let i = 0; i < n; i++) if (dirs[i][1] > 0) {
    light.sky(dirs[i], tmp);
    for (let c = 0; c < 3; c++) { rad[3 * i + c] = tmp[c]; up[c] += tmp[c] * dirs[i][1] * 4 * Math.PI / n; }
  }
  // The ground returns what reaches it: this is the warm light under a ledge.
  const back = groundAlbedo.map((a, c) => a / Math.PI * (up[c] + light.sun[c] * light.L[1] * (1 - shade)));
  for (let i = 0; i < n; i++) if (dirs[i][1] <= 0) for (let c = 0; c < 3; c++) rad[3 * i + c] = back[c];
  const cube = new Float32Array(18);
  for (let f = 0; f < 6; f++) for (let i = 0; i < n; i++) {
    const w = dot(dirs[i], axes[f]);
    if (w > 0) for (let c = 0; c < 3; c++) cube[3 * f + c] += rad[3 * i + c] * w * 4 * Math.PI / n;
  }
  return cube;
}

export function resolveLight(scene, spec, { key = .18, exposure, bloom = .35, wrap = .12, ripples = 1, seed = 1, tooth = 0 } = {}) {
  const { W, H, scale, w, h, horizon, eye, focal, albedo, normal, emit, dist, owner, thin, standers, shade, nook } = scene;
  const light = readLight(scene, spec), { L, sun } = light, N = W * H;
  const hdr = new Float32Array(3 * N), lit = new Uint8Array(N), cx = w / 2;
  const casters = standers.filter(s => s.shadow && s.mw && s.mh).map(s => ({ ...s, X: ((s.x0 + s.mw / 2) / scale - w / 2) * s.Z / focal }));
  // The sun is a disc, not a point: five rays across it make a shadow soften as it leaves its caster.
  const side = unit([L[2], 0, -L[0]]), over = [side[1] * L[2] - side[2] * L[1], side[2] * L[0] - side[0] * L[2], side[0] * L[1] - side[1] * L[0]];
  const rays = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => {
    const r = unit([0, 1, 2].map(c => L[c] + light.soft * (a * side[c] + b * over[c]))), flat = Math.hypot(r[0], r[2]);
    // A standing thing is a card. To cast, the card is turned to face the light, so a thing lit
    // from the side throws a shadow as wide as it is, as a round thing would.
    const hx = flat ? r[0] / flat : 0, hz = flat ? r[2] / flat : 1, turn = hz < 0 ? -1 : 1;
    return { r, flat, hx, hz, ux: turn * hz, uz: -turn * hx };
  });
  function seen(X, Y, Z, self) {
    let open = 0;
    for (const { r, flat, hx, hz, ux, uz } of rays) {
      let clear = 1;
      if (flat > 1e-6) for (const s of casters) {
        if (s.id === self) continue;
        const t = ((s.X - X) * hx + (s.Z - Z) * hz) / flat;
        if (!(t > 0)) continue;
        const hy = Y + t * r[1];
        if (hy < 0) continue;
        const across = (X + t * r[0] - s.X) * ux + (Z + t * r[2] - s.Z) * uz;
        const i = Math.floor((cx + focal * (s.X + across) / s.Z) * scale) - s.x0, j = Math.floor((horizon + focal * (eye - hy) / s.Z) * scale) - s.y0;
        if (i >= 0 && j >= 0 && i < s.mw && j < s.mh && s.mask[j * s.mw + i]) { clear = 0; break; }
      }
      open += clear;
    }
    return open / rays.length;
  }
  // The ground's own mean matter and how much of it lies in shadow set what it throws back.
  const mean = [0, 0, 0];
  let count = 0, shaded = 0, probes = 0;
  for (let k = 0; k < N; k += 97) if (owner[k] === GROUND) {
    for (let c = 0; c < 3; c++) mean[c] += albedo[3 * k + c];
    count++;
    const j = Math.floor(k / W), y = (j + .5) / scale, x = (k % W + .5) / scale;
    if (count % 7 === 0) { probes++; shaded += 1 - seen((x - cx) * dist[k] / focal, 0, dist[k], -1) * (shade ? shade((x - cx) * dist[k] / focal, 0, dist[k], 0, 1, 0, L, light.soft) : 1); }
  }
  const cube = surround(light, count ? mean.map(v => v / count) : [.2, .2, .2], probes ? shaded / probes : 0);
  const v = [0, 0, 0], col = [0, 0, 0], horizonSky = [0, 0, 0];
  const cosDisc = Math.cos(light.disc), beta = TAU.map((t, c) => (t + light.haze[c] * .3) / SCALE_HEIGHT);
  function airBetween(d, x, c0) {
    // Distance is air: the far thing fades into the sky that stands behind it at the horizon.
    light.sky(unit([(x - cx) / focal, .015, 1]), horizonSky);
    for (let c = 0; c < 3; c++) { const T = Math.exp(-beta[c] * d); c0[c] = c0[c] * T + horizonSky[c] * (1 - T); }
  }
  for (let j = 0; j < H; j++) {
    const y = (j + .5) / scale;
    for (let i = 0; i < W; i++) {
      const k = j * W + i, x = (i + .5) / scale, kind = owner[k];
      if (kind === WATER) continue;
      const view = unit([(x - cx) / focal, (horizon - y) / focal, 1]);
      if (kind === SKY) {
        light.sky(view, col);
        if (light.disc && dot(view, L) > cosDisc) for (let c = 0; c < 3; c++) col[c] += sun[c] * 60;
      } else {
        const Z = dist[k], X = (x - cx) * Z / focal, Y = kind === GROUND ? 0 : eye - (y - horizon) * Z / focal;
        const nx = normal[3 * k], ny = normal[3 * k + 1], nz = normal[3 * k + 2];
        const facing = (nx * L[0] + ny * L[1] + nz * L[2] + wrap) / (1 + wrap);
        // A solid (solid.js) answers for itself what a card can only stand in for: what it puts
        // between a point and the sun, and how much of the sky a nook beside it can see.
        const open = facing > 0 ? seen(X, Y, Z, kind) * (shade ? shade(X, Y, Z, nx, ny, nz, L, light.soft) : 1) : 0;
        const nooked = nook ? nook(X, Y, Z, nx, ny, nz) : 1;
        lit[k] = open > .5 ? 1 : 0;
        for (let c = 0; c < 3; c++) {
          const around = (nx * nx * cube[(nx > 0 ? 0 : 3) + c] + ny * ny * cube[(ny > 0 ? 6 : 9) + c] + nz * nz * cube[(nz > 0 ? 12 : 15) + c]) * nooked;
          col[c] = albedo[3 * k + c] / Math.PI * (around + sun[c] * Math.max(0, facing) * open);
          // A thin thing between the eye and the sun passes light through: a cloud's bright rim.
          if (thin[k]) col[c] += thin[k] * sun[c] / Math.PI * (.15 + 2.5 * Math.max(0, dot(view, L)) ** 10);
        }
        airBetween(Z, x, col);
      }
      for (let c = 0; c < 3; c++) hdr[3 * k + c] = col[c] + emit[3 * k + c];
    }
  }
  // Water mirrors what stands above the horizon, more at a grazing view, broken by ripples that
  // grow towards the eye; under the mirror is its own dark body, lit as ground.
  const Yh = horizon * scale;
  for (let j = Math.ceil(Yh); j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i;
    if (owner[k] !== WATER) continue;
    const y = (j + .5) / scale, x = (i + .5) / scale, drop = j + .5 - Yh, near = drop / (H - Yh);
    const wob = ripple(x / (14 + 60 * near), y / (1.2 + 5 * near), seed) * ripples;
    const mi = clamp(Math.round(i + wob * 26 * near * scale), 0, W - 1), mj = clamp(Math.round(Yh - drop * (1 + wob * 1.6) - 1), 0, Math.ceil(Yh) - 1);
    const view = unit([(x - cx) / focal, (horizon - y) / focal, 1]), cos = clamp(-view[1] + wob * .08, 0, 1), F = .02 + .98 * (1 - cos) ** 5;
    const Z = dist[k], open = seen((x - cx) * Z / focal, 0, Z, -1) * (shade ? shade((x - cx) * Z / focal, 0, Z, 0, 1, 0, L, light.soft) : 1);
    lit[k] = open > .5 ? 1 : 0;
    for (let c = 0; c < 3; c++) {
      const body = albedo[3 * k + c] / Math.PI * (cube[6 + c] + sun[c] * L[1] * open);
      col[c] = F * hdr[3 * (mj * W + mi) + c] + (1 - F) * body;
    }
    airBetween(Z, x, col);
    for (let c = 0; c < 3; c++) hdr[3 * k + c] = col[c] + emit[3 * k + c];
  }
  // Exposure is the eye's: the picture's geometric mean is set to a middle key unless one is given.
  let sumLog = 0;
  for (let k = 0; k < N; k++) sumLog += Math.log(Math.min(4, luma(hdr[3 * k], hdr[3 * k + 1], hdr[3 * k + 2])) + 1e-5);
  const gain = exposure ?? key / Math.exp(sumLog / N);
  // Glare: what overflows the eye spreads around its source.
  const q = 4, bw = Math.ceil(W / q), bh = Math.ceil(H / q), glare = new Float32Array(3 * bw * bh);
  if (bloom) {
    const counts = new Float32Array(bw * bh);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const b = Math.floor(j / q) * bw + Math.floor(i / q), k = j * W + i;
      for (let c = 0; c < 3; c++) glare[3 * b + c] += Math.min(40, Math.max(0, hdr[3 * k + c] * gain - .9));
      counts[b]++;
    }
    for (let b = 0; b < bw * bh; b++) for (let c = 0; c < 3; c++) glare[3 * b + c] /= counts[b];
    const tmp = new Float32Array(glare.length), r = Math.max(1, Math.round(bw * .022));
    for (let pass = 0; pass < 3; pass++) for (const [from, to, dx, dy] of [[glare, tmp, 1, 0], [tmp, glare, 0, 1]]) {
      for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) for (let c = 0; c < 3; c++) {
        let s = 0;
        for (let o = -r; o <= r; o++) s += from[3 * (clamp(j + o * dy, 0, bh - 1) * bw + clamp(i + o * dx, 0, bw - 1)) + c];
        to[3 * (j * bw + i) + c] = s / (2 * r + 1);
      }
    }
  }
  // A filmic shoulder (Narkowicz's fit), averaged down to the picture, then encoded.
  const film = x => clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0, 1);
  const encode = x => x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055;
  const rgb = new Uint8ClampedArray(3 * w * h), value = new Float32Array(w * h), per = scale * scale;
  // What a painter needs of the motif beside its colour: what each sample belongs to, and whether the sun reaches it.
  const parts = { owner: new Uint16Array(w * h), lit: new Uint8Array(w * h) };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const acc = [0, 0, 0];
    for (let b = 0; b < scale; b++) for (let a = 0; a < scale; a++) {
      const i = x * scale + a, j = y * scale + b, k = j * W + i, g = Math.floor(j / q) * bw + Math.floor(i / q);
      for (let c = 0; c < 3; c++) acc[c] += film(hdr[3 * k + c] * gain + bloom * glare[3 * g + c]);
    }
    const grain = tooth ? (hash(x, y, seed + 7) - .5) * tooth : 0, at = y * w + x;
    for (let c = 0; c < 3; c++) rgb[3 * at + c] = 255 * encode(acc[c] / per) + grain;
    value[at] = encode(luma(acc[0] / per, acc[1] / per, acc[2] / per));
    parts.owner[at] = owner[y * scale * W + x * scale]; parts.lit[at] = lit[y * scale * W + x * scale];
  }
  return { w, h, rgb, value, gain, light, seen: parts, reads: readValues(scene, value, lit) };
}

// The machine's read of the lit picture, in displayed value (0 black to 1 white): for each standing
// thing its lit and shaded sides and how much of it the sun reaches; for the ground the same; and
// the share of the picture in dark, middle and light. It measures. A person still has to look.
export function readValues(scene, value, lit) {
  const { W, w, h, scale, owner, standers } = scene, rows = new Map();
  const zones = [0, 0, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * scale * W + x * scale, id = owner[k], val = value[y * w + x];
    zones[val < .33 ? 0 : val < .66 ? 1 : 2]++;
    if (id === SKY) continue;
    const r = rows.get(id) ?? rows.set(id, [0, 0, 0, 0]).get(id);
    if (lit[k]) { r[0] += val; r[1]++; } else { r[2] += val; r[3]++; }
  }
  const read = (name, r = [0, 0, 0, 0]) => ({ name, lit: r[1] ? r[0] / r[1] : null, shade: r[3] ? r[2] / r[3] : null, sunlit: r[1] + r[3] ? r[1] / (r[1] + r[3]) : 0 });
  return {
    zones: zones.map(n => n / (w * h)), ground: read('ground', rows.get(GROUND)), water: read('water', rows.get(WATER)),
    things: standers.filter(s => s.name).map(s => read(s.name, rows.get(s.id))),
  };
}
