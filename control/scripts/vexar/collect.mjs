// Cache the legacy World payload apart from the optional live preview finish.
// The opt-out is a comparison switch. The source recipes contain no lighting.
import { resolveWorldScene } from '../../lib/graph/worlds/world-scene.js';
import { examples } from './defaults.mjs';
import { serialize } from 'node:v8';
import { writeFileSync } from 'node:fs';
for (const [name, manifest] of Object.entries(examples())) {
  if (process.argv[3] && !process.argv.slice(3).includes(name)) continue;
  const read = async (opts) => (await resolveWorldScene({ manifest, title: null }, opts)).payload;
  const save = (id, p) => writeFileSync(process.argv[2] + '/' + id + '.data', serialize(p));
  save(name, await read({ live: true, houseLighting: false }));
  if (name === 'wolf') save('pigment', await read({ unshaded: true }));
}
