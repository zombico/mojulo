// Conservative, local transport of a wet pigment deposit. Normalised art
// controls, not elapsed seconds or a calibrated fluid model. Coverage is
// the original mark's alpha in [0,1], registered to the paper samples.
export function wickInk(sheet, coverage, { load, binder }, { wetness = .7, steps = 32, uniform = false, deposited = false } = {}) {
  const { w, h, capacity, alongX, alongY } = sheet;
  const n = w * h;
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1 ||
      [coverage, capacity, alongX, alongY].some(a => a != null && a.length !== n) ||
      !coverage || !capacity) throw Error('wickInk: expected one sample per cell');
  if (![load, binder, wetness].every(v => Number.isFinite(v) && v >= 0 && v <= 1) ||
      !Number.isInteger(steps) || steps < 0 || steps > 128) throw Error('wickInk: controls are 0–1 and steps are 0–128');

  const mass = new Float64Array(n), mobile = new Float64Array(n), delta = new Float64Array(n);
  const right = new Float32Array(n), down = new Float32Array(n);
  // Each undirected bond has one conductance. A sealed cell closes its
  // incident bonds. At most four neighbours can each take 1/4 of mobile ink.
  function bond(i, j, axis) {
    const a = capacity[i], b = capacity[j];
    if (!a || !b) return 0;
    const pores = 2 * a * b / (a + b);
    const fibre = axis ? Math.min(1, (axis[i] + axis[j]) * .65) : 0;
    return .25 * Math.min(1, pores * (.72 + 3 * fibre)) * wetness * (1 - binder);
  }
  let initial = 0;
  for (let i = 0; i < n; i++) {
    if (!(coverage[i] >= 0 && (deposited ? Number.isFinite(coverage[i]) : coverage[i] <= 1) && capacity[i] >= 0 && Number.isFinite(capacity[i]))) {
      throw Error('wickInk: invalid coverage or pore capacity');
    }
    mass[i] = coverage[i] * (deposited ? 1 : load);
    mobile[i] = mass[i] * wetness;
    initial += mass[i];
    if (i % w !== w - 1) right[i] = bond(i, i + 1, alongX);
    if (i + w < n) down[i] = bond(i, i + w, alongY);
  }
  // Control experiment: replace the bond field with its spatial mean.
  // Keep exactly the same no-flow boundary and drying schedule.
  const pull = new Float32Array(n);
  for (let i = 0; i < n; i++) pull[i] = 1 / (1 + .85 * capacity[i]);
  if (uniform && n > 1) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      if (right[i]) sum += right[i] * (pull[i] + pull[i + 1]) / 2;
      if (down[i]) sum += down[i] * (pull[i] + pull[i + w]) / 2;
    }
    pull.fill(1);
    const mean = sum / (2 * n - w - h);
    for (let i = 0; i < n; i++) {
      if (i % w !== w - 1) right[i] = mean;
      if (i + w < n) down[i] = mean;
    }
  }
  // Higher pore volume draws mobile ink toward the more receptive
  // neighbour. The bounded potential preserves the outgoing flux limit.

  // Paired transfers read the same state. Drying immobilises pigment in
  // place, removing it only from the mobile pool, never from total mass.
  const remaining = Math.exp(-.025 - .14 * binder - .12 * (1 - wetness));
  for (let t = 0; t < steps; t++) {
    delta.fill(0);
    for (let i = 0; i < n; i++) {
      if (right[i]) {
        const flow = right[i] * (mobile[i] * pull[i] - mobile[i + 1] * pull[i + 1]);
        delta[i] -= flow;
        delta[i + 1] += flow;
      }
      if (down[i]) {
        const flow = down[i] * (mobile[i] * pull[i] - mobile[i + w] * pull[i + w]);
        delta[i] -= flow;
        delta[i + w] += flow;
      }
    }
    for (let i = 0; i < n; i++) {
      mass[i] += delta[i];
      mobile[i] = (mobile[i] + delta[i]) * remaining;
    }
  }
  let total = 0, outside = 0;
  for (let i = 0; i < n; i++) {
    total += mass[i];
    if (coverage[i] === 0) outside += mass[i];
  }
  return { mass, initial, total, outside };
}
