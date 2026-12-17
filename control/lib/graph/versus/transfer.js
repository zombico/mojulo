// Frames on the existing 60 Hz clock. Duration, first cancel, active start/end.
const scores = {
  'fable-of-artesia': [
    [29, 20, 10, 13],
    [30, 21, 10, 14],
    [45, 45, 17, 22],
  ],
  'ebon-spirits': [
    [44, 34, 18, 22],
    [46, 36, 19, 23],
    [54, 54, 23, 28],
  ],
  'fallen-angel': [
    [24, 15, 7, 10],
    [24, 15, 7, 10],
    [40, 40, 13, 18],
  ],
};
export function transferArsenal(source, rail) {
  const a = structuredClone(source),
    moves = a.weapons.find((w) => w.id === 'sword').moves;
  const chain = ['cut-1', 'cut-2', rail === 'ebon-spirits' ? 'cut-3' : 'cleave'];
  chain.forEach((id, i) => {
    const [frames, cancel, start, end] = scores[rail][i];
    const m = moves[id];
    m.frames = frames;
    m.contact = [start / frames, end / frames];
    if (i < 2) m.cancel = cancel;
  });
  return a;
}
const ease = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
export function transfer(m, u, rail) {
  const f = u * m.frames,
    on = m.window[0] * m.frames,
    off = m.window[1] * m.frames;
  const amount = (m.travel?.m ?? 0) * 1000,
    heavy = rail === 'ebon-spirits',
    speed = rail === 'fallen-angel';
  const land = on - (heavy ? 3 : speed ? 1 : 2),
    push = land * 0.28;
  const rearStart = off + 0.2,
    finish = off + (m.end - off) * 0.9;
  const go = (a, b) => ease((f - a) / (b - a));
  const lead = go(push, land),
    rear = go(rearStart, finish);
  // First support is the back leg. Transfer across the split stance before recovery.
  const load = go(0, push + 0.6),
    cross = go(push + 0.6, on + 0.45),
    settle = go(off + 0.35, m.end);
  const side = (heavy ? 86 : speed ? 56 : 71) * (load - 2 * cross + settle);
  const wind = load - cross,
    brace = cross - settle;
  const stride = amount * (0.59 * go(push, on) + 0.41 * go(rearStart, finish));
  const y = m.offset + stride - 81 * wind + 42 * brace;
  const feet = {};
  for (const [s, q] of [
    ['L', lead],
    ['R', rear],
  ]) {
    feet[s] = { y: m.offset + amount * q, lift: amount ? Math.sin(Math.PI * q) * (speed ? 42 : heavy ? 68 : 54) : 0 };
  }
  const heel = amount ? 34 * (go(push, land) - go(rearStart, finish)) : 0;
  return {
    feet,
    x: side,
    y,
    heel,
    drop: (heavy ? 94 : speed ? 45 : 68) * wind + (heavy ? 53 : 29) * brace,
    phase:
      f < push
        ? 'Load'
        : f < land
          ? 'Drive'
          : f < on
            ? 'Plant'
            : f <= off
              ? 'Strike'
              : f < finish
                ? 'Recover'
                : 'Settle',
  };
}
