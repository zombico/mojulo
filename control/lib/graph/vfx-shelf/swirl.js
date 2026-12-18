// One layer is a single travelling ribbon. Times are seconds, distances metres,
// phase, bank and spin are radians, turns is signed. A score can overlap layers.
const defaults = {
  delay: 0,
  draw: 0.34,
  hold: 0.08,
  fade: 0.42,
  radius: 0.5,
  rise: 0.18,
  z: 0.12,
  turns: 0.65,
  phase: 0,
  spin: 1.2,
  bank: 0.82,
  twist: 1.4,
  width: 0.14,
  wave: 0.09,
  opacity: 0.94,
  color: '#ffac55',
};
export const swirls = {
  flick: [
    {
      draw: 0.19,
      hold: 0.03,
      fade: 0.28,
      radius: 0.34,
      rise: 0.1,
      z: 0.25,
      turns: 0.56,
      phase: 2.6,
      width: 0.16,
      wave: 0.045,
      spin: 2.6,
    },
  ],
  ward: [
    {
      draw: 0.5,
      hold: 0.46,
      fade: 0.58,
      radius: 0.86,
      z: 0.17,
      rise: 0.44,
      turns: 1.06,
      width: 0.34,
      wave: 0.14,
      color: '#44bbff',
    },
    {
      delay: 0.14,
      draw: 0.46,
      hold: 0.31,
      fade: 0.69,
      radius: 0.91,
      z: 0.29,
      rise: 0.46,
      turns: 1.04,
      phase: 1.14,
      width: 0.21,
      wave: 0.21,
      bank: 1.4,
      color: '#b496ff',
    },
    {
      delay: 0.29,
      draw: 0.38,
      hold: 0.12,
      fade: 0.47,
      radius: 0.88,
      z: 0.24,
      rise: 0.47,
      turns: 0.84,
      width: 0.036,
      opacity: 1,
      color: '#f8feff',
    },
  ],
  ascent: Array.from({ length: 6 }, (_, i) => ({
    delay: i < 3 ? i * 0.16 : 1.17 + (i - 3) * 0.135,
    draw: i < 3 ? 0.96 : 1.26,
    hold: i < 3 ? 0.7 : 0.36,
    fade: 1.02,
    radius: i < 3 ? 2.05 : 1.24,
    z: i < 3 ? 0.37 : 0.3,
    rise: i < 3 ? 0.64 : 3.5,
    turns: i < 3 ? 0.62 : 1.21,
    phase: (i * 2 * Math.PI) / 3,
    spin: i < 3 ? -1.16 : 1.08,
    bank: i < 3 ? 1.24 : 0.28,
    twist: i < 3 ? 1.8 : 2.35,
    width: i < 3 ? 0.76 : 0.65,
    wave: i < 3 ? 0.28 : 0.16,
    color: ['#ff753a', '#ffc558', '#ff5973'][i % 3],
  })),
};
export function readSwirl(input) {
  const { layers, seed = 0, ...other } = input ?? {};
  if (
    Object.keys(other).length ||
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff ||
    !Array.isArray(layers) ||
    !layers.length ||
    layers.length > 12
  )
    throw Error('swirl requires 1–12 layers and an optional uint32 seed');
  const parsed = Array.from(layers, (entry, i) => {
    if (
      !entry ||
      typeof entry !== 'object' ||
      Array.isArray(entry) ||
      Object.keys(entry).some((k) => !Object.hasOwn(defaults, k))
    )
      throw Error('Invalid swirl layer ' + i);
    const s = { ...defaults, ...entry };
    for (const [key, value] of Object.entries(s)) {
      if (key === 'color') {
        if (typeof value !== 'string' || !/^#[a-f0-9]{6}$/i.test(value)) throw Error('swirl color needs #rrggbb');
        continue;
      }
      const [lo, hi] = {
        delay: [0, 30],
        draw: [0.01, 30],
        hold: [0, 30],
        fade: [0.01, 30],
        opacity: [0, 1],
        radius: [0.001, 50],
        width: [0.001, 10],
        turns: [-4, 4],
      }[key] ?? [-50, 50];
      if (!Number.isFinite(value) || value < lo || value > hi)
        throw Error('swirl ' + key + ' outside [' + lo + ',' + hi + ']');
    }
    return s;
  });
  const dur = Math.max(...parsed.map((s) => s.delay + s.draw + s.hold + s.fade));
  if (dur > 60) throw Error('swirl duration exceeds 60 seconds');
  return { swirl: { layers: parsed, seed }, dur };
}
export function swirlPreset(name, seed = 0, layers) {
  if (!Object.hasOwn(swirls, name)) throw Error('Unknown swirl preset');
  return readSwirl({ layers: layers === undefined ? swirls[name] : layers, seed });
}
