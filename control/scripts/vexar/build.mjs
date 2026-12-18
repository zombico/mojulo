import { houseWorld } from '../../lib/graph/scene/house-world.js';
import { houseRegister } from '../../lib/graph/scene/house-register.js';
// Run from control with the Mojulo loader. See README for the Sand fixture.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { latheToFaces } from '../../lib/graph/polygonizer/lathe-faces.js';
import { renderFigureWorldFrames } from '../../lib/graph/polygonizer/figure-render.js';
import { readGeocube } from '../../lib/graph/era/geocube.js';
import { readWeathering } from '../../lib/graph/era/weathering.js';
import { FLAT_LIGHT } from '../../lib/graph/polygonizer/vexar.js';
import { worldToSand } from '../../lib/graph/polygonizer/house-light.js';
const [root, html, bundle, out] = process.argv.slice(2);
const { createPerformance } = await import(pathToFileURL(resolve(root, 'lib/graph/jigsaw-sand/performance.js')));
const payload = JSON.parse(readFileSync(html, 'utf8').match(/,grains}=(.*);\r?\n/)[1]);
const { rig, assets } = payload;
// Store local geometry once. Downsample per mount so overlapping parts
// can separate without exposing holes during movement.
const { pose, chainAt } = createPerformance(payload);
const cells = new Map(),
  mounts = [];
for (const [j, node] of rig.entries()) {
  if ((node.layer ?? 0) > 2 || (node.coveredAt ?? 3) <= 2 || node.part === 'spark') continue;
  if (node.curve) throw Error('This rig needs curved skinning');
  const data = Buffer.from(assets[node.part], 'base64');
  const mount = mounts.length;
  mounts.push(j);
  for (let k = 0; k < data.length; k += 16) {
    const key = [mount, ...[0, 2, 4].map((i) => Math.round(data.readInt16LE(k + i) / 352))].join('/');
    if (cells.has(key)) continue;
    const grain = Buffer.from(data.subarray(k, k + 16));
    grain[15] = mount;
    cells.set(key, grain);
  }
}
const fps = 24;
const clips = {},
  impacts = {};
for (const action of ['Sentinel', 'Gravefall', 'Iron Crescent']) {
  // Strongest hard floor crossing of the solved flail. Use chain space in
  // millimetres, then place the contact in the lab's metre-scale Y-up frame.
  const radius = rig.find((n) => n.drag).drag.radius;
  let prev = chainAt(0, action, 0).pts.at(-1);
  for (let i = 1; i <= 300; i++) {
    const p = chainAt(i / 60, action, 0).pts.at(-1),
      closing = (prev[1] - p[1]) * 0.06;
    if (p[1] <= radius + 3 && closing > 1 && (!impacts[action] || closing > impacts[action].closing)) {
      impacts[action] = {
        t: i / 60,
        pos: [(p[0] - payload.center[0]) / 1000 - 0.1, 0.025, (p[2] - payload.center[2]) / 1000 - 0.3],
        closing,
        slip: Math.hypot(p[0] - prev[0], p[2] - prev[2]) * 0.06,
      };
    }
    prev = p;
  }
  const keys = [];
  for (let i = 0; i <= 5 * fps; i++) {
    const rows = pose(i / fps, action, 0, 0);
    for (const j of mounts) {
      const { m, t } = rows[j];
      for (let r = 0; r < 3; r++) keys.push(...m.slice(r * 3, r * 3 + 3), t[r] / 1000);
    }
  }
  clips[action] = Buffer.from(Float32Array.from(keys).buffer).toString('base64');
}
const motion = { impacts, fps, count: mounts.length, clips };
const sand = Buffer.concat([...cells.values()]).toString('base64');
function triangles(faces) {
  const data = [];
  for (const { corners } of faces) {
    for (let j = 2; j < corners.length; j++) for (const i of [0, j - 1, j]) data.push(...worldToSand(corners[i]));
  }
  return Buffer.from(Int16Array.from(data, (x) => Math.round(x * 5000)).buffer).toString('base64');
}
const figure = triangles(renderFigureWorldFrames({ garment: 'tunic', motion: 'walk' }, 12).frames[2].faces);
const vase = triangles(
  latheToFaces(
    {
      axisFrom: { x: 0, y: 0, z: 0 },
      axisTo: { x: 0, y: 0, z: 1 },
      profile: [0.19, 0.22, 0.32, 0.38, 0.4, 0.39, 0.32, 0.19, 0.13, 0.13, 0.16].map((radius, i) => ({
        radius,
        t: i / 10,
      })),
      crossSections: 60,
      samples: 80,
    },
    { light: FLAT_LIGHT, caps: false },
  ),
);
const worlds = ['gothic-night', 'island-noon', 'jungle-haze', 'bright-meadow'].map((id, i) => {
  const cube = readGeocube(id);
  const hours = Array.from({ length: 24 }, (_, hour) => houseWorld(cube, { hour }));
  return {
    id,
    start: [22, 17, 9, 13][i],
    hours,
    registers: ['continuous', 'cel', 'ink-wash'].map((r) => houseRegister(cube, r)),
  };
});
const page = readFileSync('scripts/vexar/lab.html', 'utf8');
writeFileSync(
  out,
  page
    .replace('/*DATA*/', () =>
      JSON.stringify({
        worlds,
        figure,
        vase,
        sand,
        motion,
        wear: readWeathering({ weathering: 0.82 }).amount,
      }),
    )
    .replace('/*APP*/', () => readFileSync(bundle, 'utf8').replaceAll('</script', '<\\/script')),
);
