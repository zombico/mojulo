// Optical comparison using native GeoCity meshes with their mapped textures disabled.
// cd control && node --loader ./scripts/mcp-stdio-loader.mjs scripts/lakeshore-building-study.mjs OUT
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { resolveWorldScene } from '../lib/graph/worlds/world-scene.js';
import { emitThreeWorld } from '../lib/graph/scene/scene-three.js';
import { drawnGround, SETTLE } from '../lib/graph/geocity/settle.js';
import { faceSight } from '../lib/graph/shoot/clearance.js';

const out = process.argv[2];
if (!out) throw new Error('Specify an output directory');
const manifest = {
  kind: 'geocube', cube: 'valley-morning', show: 'geocity', seed: 2, hour: 'noon', flow: false,
  geocity: { metro: { from: 'lakeshore', rings: { core: 350, frame: 700 } }, extent: [1800, 1500],
    water: { sides: ['s'], depth: 200 }, core: [0.5, 0.2], evoke: 'neighbourhood', at: 'core', junctions: 'road',
    streetDetail: { at: [407, 158], radius: 55, limit: 12, polish: true },
    shopWalk: { path: [[413, 115], [413, 190], [388, 190]], radius: 13, limit: 24,
      destination: [409.68, 148.34], families: true } },
};
const { payload } = await resolveWorldScene({ ref: 'sk_lakeshore_building_study', title: 'Lakeshore | Building families', manifest });
const buildings = payload.geocity.shopWalk?.buildings ?? [];
const wanted = [
  ['shop-flats', 'Shop and flats'],
  ['walk-up', 'Recessed walk-up'],
  ['corner', 'Wrapped corner'],
];
const ground = drawnGround(payload.faces, [...new Set([...SETTLE.walked, ...SETTLE.carriage])]);
const sight = faceSight(payload.faces);
const dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0);
function frame(name, b) {
  const f = b.fronts[0], corner = b.fronts.length > 1, other = b.fronts[1], z = f.at[2];
  const extent = Array.isArray(b.top) ? b.top.at(-1) : b.top;
  const h = Number.isFinite(extent) && extent > z + 4 ? extent - z : (b.storeys || 3) * 3.25;
  const N = corner ? [f.N[0] + other.N[0], f.N[1] + other.N[1]] : f.N.slice(0, 2);
  const L = Math.hypot(...N), n = N.map(v => v / L), t = [-n[1], n[0]];
  const a = corner
    ? [Math.abs(f.N[0]) > 0.5 ? f.at[0] : other.at[0], Math.abs(f.N[1]) > 0.5 ? f.at[1] : other.at[1]]
    : f.at.slice(0, 2);
  const target = [a[0] + n[0] * 0.2, a[1] + n[1] * 0.2, z + h * 0.34];
  const options = [];
  for (const distance of [17, 20, 14, 12]) for (const side of [0.23, -0.23, 0.42, -0.42, 0]) {
    const xy = a.map((v, i) => v + n[i] * distance + t[i] * distance * side);
    const floor = ground.at(...xy, z, 6);
    if (!floor) continue;
    const cameraPosition = [...xy, floor.z + 2.65];
    const hit = sight(cameraPosition, target);
    if (hit >= 0 && hit < 0.78) continue;
    options.push({ cameraPosition, lookAt: target, horizontalFov: Math.min(96, Math.max(68, Math.atan(h * 0.67 * 16 / (9 * distance)) * 360 / Math.PI)) });
  }
  if (!options.length) throw new Error('No clear view of ' + name);
  return { name, worldFraming: options[0] };
}
const studies = wanted.map(([kind, name]) => {
  const b = buildings.filter(b => b.family === kind).sort((a,b) => Math.abs(a.fronts[0].at[1]-147)-Math.abs(b.fronts[0].at[1]-147))[0];
  if (!b) throw new Error('No ' + kind + ' on this seed-2 walk');
  return { building: b, camera: frame(name, b) };
});
const cameras = [...studies.map(s => s.camera), ...payload.cameras];
const mono = (hex) => {
  if (typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) return '#a0a0a0';
  const rgb = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16));
  const n = Math.round(47 + 0.76 * dot(rgb, [0.2126,0.7152,0.0722]));
  return '#' + n.toString(16).padStart(2,'0').repeat(3);
};
const clayFace = ({ texture, textureLit, uv, spec, smoothSpec, metal, glow, ...f }) => ({
  ...f, fill: mono(f.plainFill || f.fill), ...(f.cornerFills ? { cornerFills: f.cornerFills.map(mono) } : {}),
});
const clay = { ...payload, bg: '#b5bcc5', sky: null, textures: {}, faces: payload.faces.map(clayFace),
  repeats: (payload.repeats ?? []).filter(r => !/^geocity:(tree-|vehicle|lamp|signal|pole|hydro|pit|sign|papers|planter)/.test(r.group)).map(r => ({ ...r, template: r.template.map(clayFace), transforms: r.transforms.map(t => {
    if (!t.tint) return t;
    const k = dot(t.tint, [0.2126, 0.7152, 0.0722]);
    return { ...t, tint: [k,k,k] };
  }) })),
};
await mkdir(out, { recursive: true });
for (const [id, s] of [['native', payload], ['clay', clay]]) {
  await writeFile(join(out, id+'.html'), emitThreeWorld({ ...s, cameras, inline: true, pack: true }));
}
await writeFile(join(out,'recipe.json'), JSON.stringify(manifest,null,2)+'\n');
await writeFile(join(out,'study.json'), JSON.stringify({ buildings, studies, cameras, worldFaces:payload.faces.length,
  texturesInNative: Object.keys(payload.textures ?? {}).length, mappedTextureKeysInClay: Object.keys(clay.textures).length },null,2)+'\n');
console.log(JSON.stringify(studies.map(({ building, camera })=>({ family:building.family, view:camera.worldFraming }))));
