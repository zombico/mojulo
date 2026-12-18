import { deserialize } from 'node:v8';
import { readFileSync, writeFileSync } from 'node:fs';
import { emitThreeWorld } from '../../lib/graph/scene/scene-three.js';
import { resolveWorldScene } from '../../lib/graph/worlds/world-scene.js';
import { examples } from './defaults.mjs';
const root = process.argv[2];
const read = (n) => deserialize(readFileSync(root + '/' + n + '.data'));
for (const [name, m] of Object.entries(examples())) {
  if (process.argv[3] && !process.argv.slice(3).includes(name)) continue;
  for (const mode of ['before', 'after']) {
    const p =
      mode === 'before'
        ? read(name)
        : (await resolveWorldScene({ manifest: m, title: null }, { live: true })).payload;
    if (mode === 'after' && !p.houseLighting) throw Error('No automatic response for ' + name);
    console.log(name, mode, p.faces.length);
    const cam = { apartment: 2, shop: 2, vehicle: 1, town: 0, wolf: 1, anime: 0, figure: 1 }[name];
    p.cameras = [p.cameras[cam]];
    delete p.walkers;
    delete p.figures;
    p.viewBox = { width: 960, height: 600 };
    const shot = p.cameras[0].worldFraming;
    if (name === 'shop')
      Object.assign(shot, { cameraPosition: [3, -2.5, 7.8], lookAt: [15, -19, 2.8], horizontalFov: 72 });
    if (['anime', 'figure'].includes(name)) {
      shot.lookAt[2] = 1.35;
      shot.cameraPosition[2] = 1.58;
      shot.horizontalFov = 30;
    }
    if (name === 'vehicle') shot.horizontalFov = 33;
    if (name === 'wolf') shot.horizontalFov = 46;
    const html = emitThreeWorld({ ...p, inline: true, hud: false, walk: false });
    writeFileSync(root + '/' + name + '-' + mode + '.html', html);
  }
}
