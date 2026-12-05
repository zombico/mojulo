// everyday-objects.jpg: a sheet of useful things, each an OpenSCAD recipe mint_solid takes as it is: three recipe-book
// parts at their defaults, then a few lines over the mechanical library (ISO hardware, a board's enclosure, a storage
// bin, gears). Drawn on the World page from the front three-quarter and fitted to its tile.
//
//   node docs/images/src/everyday-objects/run.mjs [workDir]
//
// No database writes. MOJULO_CHROMIUM names the browser when none is found on its own; ffmpeg on PATH (or FFMPEG)
// tiles the sheet.
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const control = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../control');
const work = path.resolve(process.argv[2] || path.join(tmpdir(), 'mj-everyday-objects'));
mkdirSync(work, { recursive: true });
process.chdir(control);
register(pathToFileURL(path.join(control, 'scripts/mcp-stdio-loader.mjs')).href);
const imp = (p) => import(pathToFileURL(path.join(control, p)).href);
const { resolveWorldScene } = await imp('lib/graph/worlds/world-scene.js');
const { emitThreeWorld } = await imp('lib/graph/scene/scene-three.js');
const { renderWorldToPng } = await imp('lib/graph/scene/scene-png.js');

// a recipe-book part at its defaults, tinted: one program, or a library of modules with its parts named
async function bookPart(id, colour, partColours = {}) {
  const { part, source } = await imp(`book/chapters/solids/${id}/builder.js`);
  const out = source(Object.fromEntries(Object.entries(part.params).map(([k, v]) => [k, v.default])));
  if (typeof out !== 'string') {
    const parts = Object.fromEntries(Object.entries(out.parts).map(([k, st]) => [k, `color("${partColours[k] ?? colour}") ${st}`]));
    return { source: out.source, parts };
  }
  // its program defines modules, which a color() block cannot hold: wrap it in one and tint the call
  return { source: `module book_part() {\n${out}\n}\ncolor("${colour}") book_part();` };
}

const ITEMS = [
  ['wall-hook', await bookPart('wall-hook', '#d9d4c7')],
  ['phone-stand', await bookPart('phone-stand', '#4f7fa8')],
  ['lidded-box', await bookPart('lidded-box', '#c98b4e', { lid: '#e8c79c' })],
  ['pi-case', 'color("#8fbfae") mj_enclosure([90, 62, 24], board = "rpi4", part = "base");'],
  ['storage-bin', 'color("#d6503c") mj_gridfinity_bin(2, 1, 4);'],
  ['bolt-nut', [
    'color("#b9bec4") {',
    '  mj_bolt_and_nut("M8", 40, 26);',
    '  translate([22, 0, 0]) mj_washer("M8");',
    '  translate([22, 0, 1.8]) mj_washer("M8");',
    '}',
  ].join('\n')],
  ['gear-pair', [
    'color("#e2b33c") mj_spur_gear(2, 24, 8, bore = 5);',
    'color("#5b8f5a") mj_gear_meshed(2, 24, 14) mj_spur_gear(2, 14, 8, bore = 5);',
  ].join('\n')],
  ['motor-pulley', [
    'color("#30343a") mj_nema_motor(17, 40);',
    'color("#c9ccd1") translate([0, 0, 9]) mj_gt2_pulley(20);',
  ].join('\n')],
];
const W = 600, H = 460, BG = '#eef0f3', FLOOR = '#e3e6ea';
const tiles = [];
for (const [name, recipe] of ITEMS) {
  const { payload } = await resolveWorldScene({ ref: name, kind: 'scad', manifest: { kind: 'scad', units: 'mm', ...(typeof recipe === 'string' ? { source: recipe } : recipe) } });
  const faces = payload.faces.filter((f) => !f.studio);
  const pts = faces.flatMap((f) => f.corners);
  const lo = [0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i]))), hi = [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])));
  const mid = lo.map((v, i) => (v + hi[i]) / 2);
  const r = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2;
  const F = r * 400; // a floor far past the frame, so no edge shows
  faces.push({ corners: [[mid[0] - F, mid[1] - F, lo[2] - 0.01], [mid[0] + F, mid[1] - F, lo[2] - 0.01], [mid[0] + F, mid[1] + F, lo[2] - 0.01], [mid[0] - F, mid[1] + F, lo[2] - 0.01]], fill: FLOOR });
  // the front three-quarter, far enough that the object's sphere fits the tile's height
  const dir = [0.62, -0.72, 0.42], n = Math.hypot(...dir), hfov = 34;
  const vfov = 2 * Math.atan(Math.tan((hfov / 2) * Math.PI / 180) * (H / W));
  const d = (r / Math.tan(vfov / 2)) * 1.12;
  const cam = mid.map((v, i) => v + (dir[i] / n) * d);
  const html = emitThreeWorld({ faces, textures: payload.textures ?? {}, inline: true, hud: false, title: name, bg: BG, metersPerUnit: payload.metersPerUnit ?? 0.001, cameras: [{ name: 'hero', worldFraming: { cameraPosition: cam, lookAt: mid, horizontalFov: hfov, pictureCenter: [W / 2, H / 2] } }], viewBox: { width: W, height: H } });
  const png = path.join(work, `${name}.png`);
  writeFileSync(png, await renderWorldToPng(html, { width: W, height: H, deviceScaleFactor: 2 }));
  tiles.push(png);
  console.log(`drew ${name}`);
}
const out = path.join(work, 'everyday-objects.jpg');
const inputs = tiles.flatMap((t) => ['-i', t]);
const half = tiles.length / 2;
const row = (k) => tiles.slice(k * half, (k + 1) * half).map((_, i) => `[${k * half + i}]`).join('') + `hstack=${half}[r${k}]`;
const ff = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-loglevel', 'error', '-y', ...inputs, '-filter_complex', `${row(0)};${row(1)};[r0][r1]vstack,scale=1600:-2`, '-q:v', '3', out], { stdio: 'inherit' });
if (ff.status !== 0) throw new Error('ffmpeg could not tile the sheet');
console.log(out);
