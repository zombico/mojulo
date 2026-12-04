// THE PAINTED AIR (a spike): a game's first level drawn in an airy, painterly, rim-lit look, on the seventh generation
// or held on the sixth with every stylised-day word the sixth carries, balanced against how its characters are inked. One level of a stored game, built a few ways (VARIANTS: the cube, its
// hour, the cast's register and the ink), each written as a walkable World page and a capture page, then shot by the
// hover bot: the hero from four sides at the spawn (the rim reads against the light), and the land from the spawn and
// from above. The machine gate: the pages build and the shots are taken. The look is the operator's.
//
// Every word here is a recipe's own (era/geocube.js: `from`, `era`, `light.rim`, `glow`, `air`; a character's
// `direction.outline`; a hero row's `fxStyle.register`; a world's `shadows` and `occlusion`, the live light gen-6 opts
// into, scene/live-light.js). The register is lent to the hero's rows in this process only
// (the stored rows are never written).
//
//   MOJULO_DATA_DIR=… node scripts/spikes/painted-air/spike.mjs --game <ref> [--level coast-road-0] [--only airy,today]
//     [--out <dir>] [--no-shots] [--own]   (--own: the hero in her own clothes, no story outfit worn from the start)
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { register } from 'node:module';

register('../../mcp-stdio-loader.mjs', import.meta.url);
(await import('../../mojulo-paths.mjs')).resolveMojuloPaths();
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const game = arg('--game'), level = arg('--level', 'coast-road-0'), only = arg('--only', null)?.split(','), shots = !process.argv.includes('--no-shots'), own = process.argv.includes('--own');
const out = path.resolve(arg('--out', 'painted-air'));
if (!game) { console.error('painted-air: --game <ref> (a stored game)'); process.exit(2); }

// THE VARIANTS. `cube` over the level's own (a function of it), `hour`, the hero's `register` and the cast's `ink`
// (direction.outline: false, or { colour, width })
const AIRY = (cube) => ({
  from: 'bright-meadow', era: 'gen-7',
  // (the rim the cast wears: strong and soft, so a figure's shade side is edged in the sky's light against the land)
  light: { rim: { strength: 0.95, power: 2 } },
  ...(cube?.biocube ? { biocube: cube.biocube === 'coast' ? 'meadow' : cube.biocube } : {}),
});
// THE SIXTH GENERATION, as far as it goes: the game's own cube (its palette, its biocube, its land) with the stylised
// day's words laid over it, each one a gen-6 word (the bright meadow is a gen-6 cube): the stylised-day light, its light
// flat sky, the air past the play with its motes, each colour turned in its shade, the sunlit cream glowing, the wii
// contrast, the high key, the near calmed, the chase and vista frames, the wind; the cast baked-plus-rim under a soft
// wide rim, no ink
const SIXTH = (cube) => {
  const { era: _e, ...c } = cube ?? {};
  return {
    ...c,
    light: { ...(c.light ?? {}), reference: 'stylised-day', sky: { zenith: '#73cbf0', horizon: '#a8c8e6', fog: '#afc0d0', clouds: 0.96 }, air: { motes: true, chroma: 0.07, hue: 260 }, turn: true, glow: true, rim: { strength: 0.7, power: 1.4 } },
    contrast: 'wii', register: { steps: 0, key: 0.66 }, calm: true, frames: { chase: true, vista: {} }, wind: true,
  };
};
const VARIANTS = {
  today: { says: 'the game\'s own cube on gen-7, the ink as it is', cube: (c) => ({ ...c, era: 'gen-7' }), register: null, ink: null },
  airy: { says: 'the bright meadow\'s air, a strong soft rim, the cast cel-lit, a thin soft ink', cube: AIRY, hour: 'afternoon', register: 'anime', ink: { colour: '#4a3a52', width: 0.0035 } },
  'airy-bare': { says: 'the same, no ink: the rim alone edges the cast', cube: AIRY, hour: 'afternoon', register: 'anime', ink: false },
  // (a softer rim, wider and fainter, so the edge reads as light round the figure and not a drawn line)
  'airy-soft': { says: 'no ink, a softer wider rim', cube: (c) => ({ ...AIRY(c), light: { rim: { strength: 0.7, power: 1.4 } } }), hour: 'afternoon', register: 'anime', ink: false },
  six: { says: 'the game\'s own cube on gen-6 as it is, no ink', cube: (c) => c, ink: false },
  'six-day': { says: 'gen-6, the stylised day\'s words over the game\'s own cube, a soft rim, no ink', cube: SIXTH, hour: 'afternoon', ink: false },
  // (the live light over paint, gen-6's to opt into: the static world's shadow map at its hour, contact occlusion)
  'six-live': { says: 'the same, with the hour\'s shadow map and contact occlusion over the paint', cube: SIXTH, hour: 'afternoon', ink: false, live: { shadows: { actors: true, hour: true }, occlusion: true } },
};

const { SketchRepository } = await import('@/lib/db/repositories/sketches');
const { runSteps } = await import('@/lib/graph/gameworld/runner');
const { resolveWorldScene } = await import('@/lib/graph/worlds/world-scene');
const { emitThreeWorld } = await import('@/lib/graph/scene/scene-three');

const row = SketchRepository.getByRef(game);
if (!row) { console.error(`painted-air: no game ${game}`); process.exit(2); }
const { kind: _kind, ...W0 } = structuredClone(row.manifest);
const levelId = level.replace(/-\d+$/, '');
if (!W0.levels?.[levelId]) { console.error(`painted-air: the game has no level ${levelId} (${Object.keys(W0.levels ?? {}).join(', ')})`); process.exit(2); }

// (the register lent to the hero's rows: the resolver reads a body's register off its row's fxStyle)
const getByRef = SketchRepository.getByRef.bind(SketchRepository);
let lend = null;
SketchRepository.getByRef = (ref) => {
  const r = getByRef(ref);
  return lend && r && typeof ref === 'string' && ref.startsWith(`${game}-hero`) ? { ...r, manifest: { ...r.manifest, fxStyle: { ...(r.manifest?.fxStyle ?? {}), register: lend } } } : r;
};

await fs.mkdir(out, { recursive: true });
const made = [];
for (const [id, V] of Object.entries(VARIANTS)) {
  if (only && !only.includes(id)) continue;
  const W = structuredClone(W0), L = W.levels[levelId];
  L.style = { ...(L.style ?? {}), geocube: V.cube(L.style?.geocube ?? W.style?.geocube), ...(V.hour ? { hour: V.hour } : {}) };
  if (V.ink !== null) W.characters = { ...(W.characters ?? {}), direction: { ...(W.characters?.direction ?? {}), outline: V.ink } };
  if (V.ink === false) { const { outline: _o, ...d } = W.characters.direction; W.characters.direction = d; }
  // (her own clothes: no wardrobe outfit worn from a level's start, hero-wardrobe.js `opening`)
  if (own && W.characters?.hero?.wardrobe) W.characters.hero.wardrobe = Object.fromEntries(Object.entries(W.characters.hero.wardrobe).map(([k, S]) => { const { opening: _op, ...rest } = S; return [k, rest]; }));
  lend = V.register;
  const st = runSteps(W, { ref: game }).find((k) => k.key === `level-${level}`);
  if (!st) { console.error(`painted-air: no step level-${level}`); process.exit(2); }
  const manifest = structuredClone(st.order.manifest ?? st.order.args?.manifest);
  // (a figure a row of this database was minted without lends no clip it lacks: the stored skins may predate a motion)
  if (V.live) Object.assign(manifest, V.live);
  for (const [k, F] of Object.entries(manifest.figures ?? {})) if (/-in-/.test(k) && F.clips?.dodge_roll) { F.clips = { ...F.clips }; delete F.clips.dodge_roll; }
  const { payload } = await resolveWorldScene({ ref: `${game}-level-${level}`, manifest }, {});
  lend = null;
  const page = path.join(out, `${id}.html`), cap = path.join(out, `${id}-cap.html`);
  await fs.writeFile(page, emitThreeWorld({ ...payload, wireframe: false, walk: true, spin: false, decollide: true, hud: false, inline: false, cdn: true }));
  await fs.writeFile(cap, emitThreeWorld({ ...payload, wireframe: false, capture: true, inline: true }));
  const pilot = payload.entities.find((e) => e.pilotable), at = pilot.transform.pos;
  made.push({ id, says: V.says, page, cap, at, cast: !!Object.values(payload.figures ?? {}).some((f) => f && f.cast) });
  console.log(`${id}: ${V.says} · the hero at ${at.map((v) => v.toFixed(1)).join(', ')} · cast rig ${made.at(-1).cast ? 'on' : 'off'}`);
}

if (shots) for (const M of made) {
  // (the hero from four sides at 3.2 m, the eye a little over hers; then the land from the spawn and from above)
  const [x, y, z] = M.at, ring = [0, 90, 180, 270].map((deg) => { const a = (deg * Math.PI) / 180; return { teleport: { pos: [x + 3.2 * Math.cos(a), y + 3.2 * Math.sin(a), z + 1.9], look: [x, y, z + 1.05], vfov: 50, shot: `hero-${deg}` } }; });
  const tour = { page: M.cap, ops: [...ring, { teleport: { pos: [x + 2, y, z + 1.8], look: [x + 40, y + 40, z + 6], vfov: 62, shot: 'land-from-spawn' } }, { teleport: { pos: [x - 30, y - 50, z + 55], look: [x + 50, y + 10, z], vfov: 55, shot: 'land-above' } }] };
  const tp = path.join(out, `${M.id}-tour.json`);
  await fs.writeFile(tp, JSON.stringify(tour, null, 1));
  const r = spawnSync(process.execPath, ['scripts/hover.mjs', tp, '--out', path.join(out, `${M.id}-shots`)], { cwd: path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..'), encoding: 'utf8', env: process.env });
  console.log(`${M.id}: shots ${r.status === 0 ? 'taken' : `failed (${(r.stderr || '').trim().split('\n').at(-1)})`} → ${path.join(out, `${M.id}-shots`)}`);
}
