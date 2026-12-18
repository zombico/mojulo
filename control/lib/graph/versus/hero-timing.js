// Entries are [duration, earliest cancel] in 60 Hz frames. Final moves run to completion.
export const heroTiming = {
  'fable-of-artesia': { 'cut-1': [32, 22], 'cut-2': [33, 23], cleave: [50] },
  'ebon-spirits': { 'cut-1': [46, 36], 'cut-2': [49, 39], 'cut-3': [56] },
  'fallen-angel': { 'cut-1': [26, 16], 'cut-2': [26, 16], cleave: [46] },
};
export function dressArsenal(arsenal, id) {
  const a = structuredClone(arsenal),
    s = a.weapons.find((w) => w.id === 'sword');
  for (const [move, [frames, cancel]] of Object.entries(heroTiming[id])) {
    const m = s.moves[move];
    m.frames = frames;
    if (cancel) m.cancel = cancel;
  }
  return a;
}
