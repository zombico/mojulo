import { layeredClip, validateRig } from '../../lib/graph/polygonizer/station-loft-rig.js';
import { heroRecord, expandLayeredManifest } from '../../lib/mcp/tools/layered.js';
import { compileLayered } from '../../lib/graph/polygonizer/station-loft.js';
import { poseLayered } from '../../lib/graph/polygonizer/hero-gesture.js';
import { writeFileSync } from 'node:fs';
const outfit = {
  type: 'outfit',
  style: 'casual',
  language: {
    top: { family: 'knit', fit: 'eased', hem: 'hip', sleeve: 'short' },
    bottom: { family: 'woven', leg: 'long', fit: 'fitted' },
    tuck: true,
  },
};
const hero = heroRecord({
  cast: 'female',
  head: 'anime',
  animeStyle: 'modern-anime',
  look: 'heroine',
  gesture: 'relaxed',
  outfit,
});
const { recipe } = expandLayeredManifest({ kind: 'layered', hero });
const raw = compileLayered(recipe);
const mesh = poseLayered(raw, recipe, layeredClip(recipe.clips.gesture, validateRig(recipe.rig))(0)).mesh;
// Retain shared indices for smooth normals. Local UVs on the eyes are
// measured from each lens rather than guessed from a screen projection.
const palette = {
  ...recipe.palette,
  Hair: '#292038',
  Skin: '#ffd2b8',
  EarFold: '#bc7668',
  Iris: '#10aaac',
  Top: '#b72342',
  Trim: '#ffe5a3',
  Bottom: '#222441',
  Buckle: '#ffc857',
  Ink: '#1d0b21',
  Mouth: '#863548',
};
const surfaces = { Skin: 2, Hair: 3, Sclera: 4, Iris: 5, Ink: 6, Pupil: 6, Mouth: 7, EarFold: 2 };
const batches = new Map();
const ground = Math.min(...mesh.vertices.map((p) => p[2]));
for (const [j, f] of mesh.faces.entries()) {
  if (f.length !== 3) throw Error('Expected triangulated hero');
  const part = mesh.provenance[f[0]].part;
  let group = mesh.groups[j];
  if (/^(upperArm|foreArm)/.test(part)) group = 'Skin';
  const kind = part === 'face' && group === 'Skin' ? 10 : part.startsWith('catch') ? 8 : (surfaces[group] ?? 9);
  const id = group + '-' + kind + (kind === 5 ? part : '');
  if (!batches.has(id))
    batches.set(id, { kind, group, colour: palette[group], indices: [], points: [], ids: new Map() });
  const b = batches.get(id);
  for (const index of f) {
    if (!b.ids.has(index)) {
      b.ids.set(index, b.ids.size);
      const [x, y, z] = mesh.vertices[index];
      const h = z - ground;
      const tuck = group === 'Top' ? Math.min(1, Math.max(0, (1.14 - h) / 0.065)) : 0;
      const scale = group === 'Leather' || group === 'Buckle' ? 1.05 : 1 - 0.3 * tuck;
      b.points.push(-x * scale - 0.04, h, y * scale);
    }
    b.indices.push(b.ids.get(index));
  }
}
for (const b of batches.values())
  if (b.ids.size > 65536 || b.points.some((x) => !Number.isFinite(x) || Math.abs(x * 16000) > 32767))
    throw Error('Hero exceeds packed geometry limits');
const encode = (a) => Buffer.from(a.buffer).toString('base64');
const actor = Array.from(batches.values(), ({ kind, group, colour, indices, points }) => ({
  kind,
  group,
  colour,
  indices: encode(Uint16Array.from(indices)),
  points: encode(Int16Array.from(points, (x) => Math.round(x * 16000))),
}));
writeFileSync(process.argv[2], JSON.stringify(actor));
