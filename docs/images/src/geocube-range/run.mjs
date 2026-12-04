// geocube-<panel>.jpg: the range of the terrain a geocube makes, six panels from five cubes.
// Three from inside a world, an eye's height up its path (a valley trail between boulders, a blossom orchard on dry
// grass, a limestone escarpment in autumn), and three from outside (an island's mesa from the sea, a town under its
// cliff, a mesa on Mars).
//
//   node docs/images/src/geocube-range/run.mjs [workDir]
//
// No database writes. Each scene is resolved in this process and rendered in headless Chrome (MOJULO_CHROMIUM names
// the browser when none is found on its own; ffmpeg on PATH, or FFMPEG). The cameras were found by walking each world:
// a scout framed its high-relief places, its water and its town from eight bearings at an eye and raised, kept the
// views that nothing near blocks, and these are the ones picked from its contact sheets.
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const control = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../control');
const work = path.resolve(process.argv[2] || path.join(tmpdir(), 'mj-geocube-range'));
mkdirSync(work, { recursive: true });
process.chdir(control);
register(pathToFileURL(path.join(control, 'scripts/mcp-stdio-loader.mjs')).href);
const at = (p) => import(pathToFileURL(path.join(control, p)).href);
const { resolveWorldScene } = await at('lib/graph/worlds/world-scene.js');
const { emitThreeWorld, verticalFov } = await at('lib/graph/scene/scene-three.js');
const { renderWorldFrames } = await at('lib/motion/world-frames.js');

// [panel, cube, show, camera position, target]; seed 1 for a path (the seed a new path draws first)
export const PANELS = [
  ['valley', 'valley-morning', 'path', [17.5, 5.7, 2.7], [17.5, 76.6, 8.4]],
  ['orchard', 'sherbet-orchard', 'path', [22.4, 20.7, 4.6], [-28.7, 20.7, 3.6]],
  ['crags', 'limestone-crags', 'path', [63.6, 78.0, 5.6], [-7.0, 78.0, 11.2]],
  ['island', 'island-noon', 'land', [-12.0, 139.5, 13.9], [-12.0, 36.2, 12.9]],
  ['town', 'island-noon', 'town', [65.5, 28.6, 18.0], [18.2, 28.6, 2.0]],
  ['mars', 'mars', 'land', [-92.9, 114.5, 13.9], [-34.5, 56.1, 8.1]],
];
const W = 1280, H = 720, HFOV = 75;
for (const [panel, cube, show, pos, target] of PANELS) {
  const manifest = { kind: 'geocube', cube, show, ...(show === 'path' ? { seed: 1 } : {}) };
  const P = (await resolveWorldScene({ ref: `geocube-${panel}`, title: panel, manifest }, { era: 'gen-7' })).payload;
  const html = emitThreeWorld({ ...P, inline: true, capture: true, walk: false, decollide: true, hud: false });
  // (the same camera twice: a town's buildings are on the page only from the second frame)
  const camera = { pos, target, vfov: verticalFov(HFOV, W / H), t: 0 };
  const { pngs } = await renderWorldFrames(html, [camera, camera], { width: W, height: H, timeoutMs: 600000 });
  const png = path.join(work, `geocube-${panel}.png`), jpg = png.replace(/\.png$/, '.jpg');
  writeFileSync(png, pngs[1]);
  const r = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-q:v', '3', jpg], { stdio: 'inherit' });
  console.log(r.status === 0 ? jpg : png);
}
