// world-horizon-gen6.jpg and world-horizon-gen7.jpg: one zone of a world of zones, looked at up its trail, with the
// rest of the world on its horizon. A ring of dunes round sandstone gorges round a desert stronghold on its butte; from
// the first dune zone (a draw, a bluff of its stone standing as a cliff beside its trail) the hold stands ahead at its
// real bearing, painted kin to the local stone, drawn behind the land before it so its foot never shows.
//
//   node docs/images/src/world-horizon/run.mjs [workDir]
//
// No database writes. The world is stamped and its map page resolved in this process, then the page is rendered in
// headless Chrome (MOJULO_CHROMIUM names the browser when none is found on its own) from one camera in each era.
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const control = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../control');
const work = path.resolve(process.argv[2] || path.join(tmpdir(), 'mj-world-horizon'));
mkdirSync(work, { recursive: true });
process.chdir(control);
register(pathToFileURL(path.join(control, 'scripts/mcp-stdio-loader.mjs')).href);
const at = (p) => import(pathToFileURL(path.join(control, p)).href);
const { stampMegaworld } = await at('lib/graph/gameworld/megaworld.js');
const { gameStages } = await at('lib/graph/gameworld/levels.js');
const { resolveWorldScene } = await at('lib/graph/worlds/world-scene.js');
const { emitThreeWorld, verticalFov } = await at('lib/graph/scene/scene-three.js');
const { renderWorldFrames } = await at('lib/motion/world-frames.js');

// THE WORLD: three rings, each zone a small glyph map in its geocube; the hold's far look said by the designer
const cube = { d: { from: 'sandstone-wadi', outside: { dunes: true } }, g: 'sandstone-gorge', h: 'sandstone-gorge' };
const zone = (z) => ({ style: { geocube: cube[z[0]] }, glyphs: { tile: 24, plan: { size: 3, rows: ['A B'], route: ['A', 'B'], key: { A: { name: 'near' }, B: { name: 'far' } } } } });
// (the zone looked from: its trail up a draw, a bluff of its sandstone standing as a cliff on the west)
const draw = { style: { geocube: cube.d }, glyphs: { tile: 24, cliffs: true, rows: ['. # .', '. # .', '. # .'], regions: { rows: ['b . .', 'b . .', 'b . .'], key: { b: { name: 'the bluff', rise: 16 } } } } };
const rings = [['d1', 'd2', 'd3', 'd4'], ['g1', 'g2'], ['hold']];
const levels = Object.fromEntries(rings.flat().map((z) => [z, z === 'd1' ? draw : zone(z)]));
const world = stampMegaworld({ id: 'showcase', levels, style: { horizon: true }, megaworld: { shape: 'mandala', rings, gates: { hold: { key: 'seal', keyAt: 'g2' } }, far: { hold: { landmark: 'stronghold', silhouette: 'mesa', rise: 240, why: 'the hold is set into a great butte the map does not show' } } } });
const page = gameStages(world).find((s) => s.level === 'd1' && s.section === 'map');

// THE SHOT: on the trail near its north end, an eye's height up, looking south along it toward the hold
const W = 1280, H = 704, EYE = 3, HFOV = 80, AZ = -100, BACK = 0.08;
for (const era of ['gen-6', 'gen-7']) {
  const P = (await resolveWorldScene({ ref: 'world-horizon', title: 'the draw', manifest: page.manifest }, { era })).payload;
  const g = P.faces.filter((f) => /:trail$/.test(f.group || '')).flatMap((f) => f.corners);
  const xs = g.map((c) => c[0]), ys = g.map((c) => c[1]), z = g.reduce((a, c) => a + c[2], 0) / g.length;
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const t = (AZ * Math.PI) / 180, x = xs.reduce((a, v) => a + v, 0) / xs.length, y = Math.max(...ys) - span * BACK;
  const camera = { pos: [x, y, z + EYE], target: [x + Math.cos(t) * 150, y + Math.sin(t) * 150, z + EYE + 9], vfov: verticalFov(HFOV, W / H), t: 0 };
  const html = emitThreeWorld({ ...P, inline: true, capture: true, walk: false, decollide: true, hud: false });
  const { pngs } = await renderWorldFrames(html, [camera], { width: W, height: H, timeoutMs: 600000 });
  const png = path.join(work, `world-horizon-${era.replace('-', '')}.png`), jpg = png.replace(/\.png$/, '.jpg');
  writeFileSync(png, pngs[0]);
  const r = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-q:v', '3', jpg], { stdio: 'inherit' });
  console.log(r.status === 0 ? jpg : png);
}
