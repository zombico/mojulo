// A reading is what somebody who looked at a photograph says is in it: a horizon, the things
// standing, their distances and matter, and how each takes its outline (`points` drawn, a `span`
// of the photograph's skyline, or a `cut` by colour). This makes the plate a reading describes.
import { newScene } from '../../lib/graph/paint-2d/form.js';
import { skyline, cutOut } from '../../lib/graph/paint-2d/photo.js';

export function plateOf(reading, photo) {
  const [w, h] = reading.size, line = skyline(photo), cuts = new Map();
  // The plate at any width: the reading's numbers scaled, the outlines from the photograph's skyline.
  return function plate(width) {
    const s = width / w, at = ([x, y]) => [x * s, y * s], S = newScene({ w: width, h: Math.round(h * s), horizon: reading.horizon * s, eye: reading.eye, focal: reading.focal * s, scale: width === w ? 2 : 1 });
    S.ground({ albedo: reading.ground });
    for (const m of reading.marks ?? []) S.mark('ground', m.points.map(at), { albedo: m.albedo, alpha: m.alpha ?? 1 });
    for (const t of [...reading.things].sort((a, b) => b.distance - a.distance)) {
      let points = t.points;
      if (t.span) {
        // Up the left foot, along the photograph's skyline, down to the right foot.
        points = [t.feet[0]];
        for (let x = t.span[0]; x <= t.span[1]; x += 2) if (line[x] < reading.horizon - 2) points.push([x, line[x]]);
        points.push(t.feet[1]);
      }
      if (t.cut) {
        // Cut from the photograph: one thin strip for each run of each row the plate will sample.
        const mask = cuts.get(t.name) ?? cuts.set(t.name, cutOut(photo, t.cut.box, t.cut)).get(t.name), [x0, y0, x1, y1] = t.cut.box, tall = 1 / s;
        points = [];
        for (let y = y0; y < y1; y += tall) for (let x = x0, from = -1; x <= x1; x++) {
          const on = x < x1 && mask[Math.floor(y) * w + x];
          if (on && from < 0) from = x;
          if (!on && from >= 0) { points.push([[from, y], [x, y], [x, y + tall], [from, y + tall]]); from = -1; }
        }
      }
      const flat = t.cut ? points.flat() : points, base = Math.max(...flat.map(p => p[1])), thing = S.stand(t.cut ? points.map(part => part.map(at)) : points.map(at), { albedo: t.albedo, distance: t.distance, base: base * s, facing: t.facing, round: t.round ?? 0, bevel: t.bevel && t.bevel * s, shadow: t.shadow ?? true, name: t.name });
      if (t.apron) {
        // Below the cliff the rock's own rubble lies back at the angle it can hold, falling away to each side.
        const [l, r] = t.feet, strips = 12, wide = (r[0] - l[0]) / strips;
        for (let i = 0; i < strips; i++) S.face(thing, [[l[0] + i * wide, t.apron], [l[0] + (i + 1) * wide, t.apron], [l[0] + (i + 1) * wide, base + 2], [l[0] + i * wide, base + 2]].map(at), { facing: { az: -48 + 96 * (i + .5) / strips, tilt: 52 } });
      }
      for (const f of t.faces ?? []) S.face(thing, f.points.map(at), { facing: f.facing });
    }
    return S;
  };
}

// The word for each thing on a reading's plate, by owner: what a score files its lessons under.
export function wordsOf(reading, scene) {
  const words = new Map(reading.word ? [[1, reading.word]] : []);
  for (const t of reading.things) if (t.word) { const thing = scene.standers.find(st => st.name === t.name); if (thing) words.set(thing.id, t.word); }
  return words;
}
