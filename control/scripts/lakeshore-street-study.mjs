// Seeded native proof: two exports of the same 100 m study route.
// Run from control: node --loader ./scripts/mcp-stdio-loader.mjs scripts/lakeshore-street-study.mjs OUT [noon|dusk]
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { resolveWorldScene } from '../lib/graph/worlds/world-scene.js';
import { emitThreeWorld } from '../lib/graph/scene/scene-three.js';
import { drawnGround, SETTLE } from '../lib/graph/geocity/settle.js';
import { faceSight } from '../lib/graph/shoot/clearance.js';
import { createHash } from 'node:crypto';

const out = process.argv[2];
if (!out) throw new Error('Specify an output directory');
const requested = process.argv[3];
const hours = requested ? [requested] : ['noon', 'dusk'];
if (hours.some(h => !['noon', 'dusk'].includes(h))) throw new Error('The study takes noon or dusk');
const path = [[413, 115], [413, 190], [388, 190]];
const destination = [409.68, 148.34];
const base = {
  kind: 'geocube', cube: 'valley-morning', show: 'geocity', seed: 2, flow: false,
  geocity: { metro: { from: 'lakeshore', rings: { core: 350, frame: 700 } }, extent: [1800, 1500],
    water: { sides: ['s'], depth: 200 }, core: [0.5, 0.2], evoke: 'neighbourhood', at: 'core', junctions: 'road',
    streetDetail: { at: [407, 158], radius: 55, limit: 12, polish: true },
    streetSigns: { at: [368, 286], radius: 90, limit: 4 },
    shopWalk: { path, radius: 13, limit: 24, destination } },
};
const hash = v => createHash('sha256').update(JSON.stringify(v)).digest('hex');
await mkdir(out, { recursive: true });
for (const hour of hours) {
  const manifest = { ...base, hour };
  const { payload } = await resolveWorldScene({ ref: 'sk_lakeshore_study', title: 'Lakeshore | 100 m street study', manifest });
  const shop = payload.geocity.shopWalk.bays.find(b => Math.hypot(b.at[0] - destination[0], b.at[1] - destination[1]) < 0.5);
  if (!shop || shop.state !== 'open') throw new Error('The study lost its open destination');
  const ground = drawnGround(payload.faces, SETTLE.walked);
  const stand = (p, eye = 1.7) => {
    const top = ground.at(...p, 4, 8);
    if (!top) throw new Error('No walk at ' + p.join(','));
    return [...p, top.z + eye];
  };
  for (let k = 1; k < path.length; k++) {
    const a = path[k-1], b = path[k], n = Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1]));
    let prev;
    for (let i = 0; i <= n; i++) {
      const p = stand(a.map((v, j) => v + (b[j] - v) * i/n), 0);
      if (prev && Math.abs(prev[2] - p[2]) > 0.3) throw new Error('Too large a step on the study route at ' + p.join(','));
      prev = p;
    }
  }
  const frame = (name, cameraPosition, lookAt, horizontalFov) => ({ name, worldFraming: { cameraPosition, lookAt, horizontalFov } });
  const cameras = [
    frame('Approach', stand([413.1, 119]), [409.95, 144.8, 5.0], 66),
    frame('Market', stand([413.83, 151.68748]), [409.68, 149.05748, 5.12], 93),
    frame('Turn the corner', stand([413, 189]), [401.6, 186.2, 6.1], 70),
    ...payload.cameras,
  ];
  const sight = faceSight(payload.faces);
  const rays = cameras.slice(0, 3).map(({ name, worldFraming: f }) => ({ name, hitFraction: sight(f.cameraPosition, f.lookAt) }));
  const plate = payload.faces.filter(f => f.group === 'geocity:threshold');
  if (hour === 'dusk' && !plate.some(f => f.shadowColor?.[0] === 255)) throw new Error('The market spill has no paved receiver');
  if (hour === 'noon' && plate.some(f => f.shadowColor?.[0] === 255)) throw new Error('Noon must not have warm spill');
  const html = emitThreeWorld({ ...payload, cameras, inline: true, pack: true });
  await writeFile(join(out, hour + '.html'), html);
  await writeFile(join(out, hour + '.recipe.json'), JSON.stringify(manifest, null, 2) + '\n');
  const stats = { hour, path, routeLength: 100, cameras, rays, shop, bayCount: payload.geocity.shopWalk.bays.length,
    tierCounts: Object.fromEntries(['near', 'middle'].map(k => [k, payload.geocity.shopWalk.bays.filter(b => b.tier === k).length])),
    thresholdDecals: plate.length, routeHash: hash(payload.route ?? payload.walkers?.[0]?.path ?? []), collidersHash: hash(payload.colliders ?? []), bytes: Buffer.byteLength(html) };
  await writeFile(join(out, hour + '.json'), JSON.stringify(stats, null, 2) + '\n');
  console.log(JSON.stringify({hour, bytes:stats.bytes, bays:stats.bayCount, rays, thresholdDecals:stats.thresholdDecals}));
}
