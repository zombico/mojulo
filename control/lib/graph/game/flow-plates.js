/**
 * flow-plates — a game's STORY SLIDES painted from words: a slide may say `plate` (matte-paint/story-plate.js) in place
 * of a picture's address. The recipe keeps the words; the picture is painted each time the game is served or exported
 * and the shell's copy of the slide is pointed at it (`art`). A slide with its own `art` keeps it.
 *
 *   flowPlates(flow)                → [{ step, i, plate }] the slides that say a plate and no art
 *   withFlowPlates(manifest, srcOf) → the manifest with each such slide given `art` (srcOf(step, i, plate) → the
 *                                     address the page loads it by, or null: the slide is left as it was). A game with
 *                                     no such slide is returned as it was (the same object)
 *
 * Pure.
 */
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** The slides of a flow that say a plate and no art */
export function flowPlates(flow) {
  const out = [];
  for (const [step, s] of Object.entries(isObj(flow?.steps) ? flow.steps : {})) {
    if (!isObj(s) || !Array.isArray(s.slides)) continue;
    s.slides.forEach((x, i) => { if (isObj(x) && isObj(x.plate) && x.art === undefined) out.push({ step, i, plate: x.plate }); });
  }
  return out;
}

/** The manifest with its slides' plates given an address (see the header) */
export function withFlowPlates(manifest, srcOf) {
  const plates = flowPlates(manifest?.flow);
  if (!plates.length) return manifest;
  const steps = { ...manifest.flow.steps };
  for (const { step, i, plate } of plates) {
    const src = srcOf(step, i, plate);
    if (!src) continue;
    const slides = [...steps[step].slides];
    slides[i] = { ...slides[i], art: src };
    steps[step] = { ...steps[step], slides };
  }
  return { ...manifest, flow: { ...manifest.flow, steps } };
}
