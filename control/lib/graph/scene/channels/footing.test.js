// WHAT IS GROUND (the page's ground index, controllable/ground-index.js, takes every mesh whose raycast is three's own):
// an instanced mesh is tested instance by instance, so a scatter of thousands made ground by default costs every probe of
// the land all of them. A frame's field of stones was a level at 150 ms a frame of nothing but its ground probes. So every
// page channel that makes an instanced mesh either says it is no ground (its raycast a no-op) or is one of the few that
// are met as ground, named here with why. A new scatter that forgets fails here, before any page is slow; the ray budget
// (ray-budget.chrome.test.js, __mojCost.slow) catches it in Chrome on a land.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const DIR = path.join(process.cwd(), 'lib/graph/scene/channels');
// (instanced meshes that are met as ground, or as what stands on it, by design)
const FOOTING = Object.freeze({
  'aerial.js': 'a flight map\'s buildings, walls and roofs: what a craft flying low meets',
  'flow.js': 'traffic: the cars and their lamps on a road, met where they stand',
  'fauna.js': 'animals, a few each: bodies on the land',
  'marine.js': 'sea life, a few each: bodies in the water',
  'form-flora.js': 'a gen-7 land\'s trees: their trunks met as they stand',
});

const sources = () => {
  const out = [];
  const walk = (d) => { for (const f of readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith('.js') && !f.name.endsWith('.test.js')) out.push(p); } };
  walk(DIR);
  return out;
};

describe('what is ground', () => {
  it('every channel\'s instanced mesh says it is no ground, or is named as ground with why', () => {
    const loose = [];
    for (const p of sources()) {
      const s = readFileSync(p, 'utf8'), made = (s.match(/new THREE\.InstancedMesh\(/g) || []).length;
      if (!made || FOOTING[path.basename(p)]) continue;
      const none = (s.match(/\.raycast = (function \(\) \{\}|__noFoot)/g) || []).length;
      if (none < made) loose.push(`${path.relative(DIR, p)}: ${made} instanced, ${none} no ground`);
    }
    expect(loose).toEqual([]);
  });

  it('names only files that still make one', () => {
    for (const f of Object.keys(FOOTING)) expect(readFileSync(path.join(DIR, f), 'utf8')).toMatch(/new THREE\.InstancedMesh\(/);
  });
});
