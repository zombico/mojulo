// geocube-range.jpg: six worlds, each from one sentence, each shot from a camera its own page names, tiled three by two.
// The range of what a sentence makes: snow, coast, bamboo, canyon, a town at night, another world's ground.
// geocube-scales.jpg: one cube (island-noon) at three scales, its island, its town's street and a room, in one look.
//
//   node docs/images/src/geocube-range/run.mjs [workDir]
//
// Same environment as the other runners (a scratch MOJULO_DATA_DIR unless one is set; CHROME_BIN or MOJULO_CHROMIUM;
// ffmpeg on PATH, or FFMPEG). Each world is minted by create_sketch and exported by export_model through
// scripts/mcp-stdio.mjs, then shot by captureShot.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { captureShot, runJson } from '../lib/browser.mjs';

export const WORLDS = [
  ['alps', 'a snowy alpine valley with a river and pine forest'],
  ['coast', 'a sunny island coast with sea arches and a timber village'],
  ['bamboo', 'a misty bamboo grove with a stream at dawn'],
  ['canyon', 'a red sandstone canyon with a river at noon'],
  ['night', 'a gothic town at night under a full moon'],
  ['moon', 'a cratered moon plain under a ringed planet'],
];
// the camera each page is shot from: the first of these it names, else its first
const PREFER = ['river', 'lake', 'shore', 'cliff-top', 'street', 'trailhead'];
const work = path.resolve(process.argv[2] || path.join(tmpdir(), 'mj-geocube-range'));
mkdirSync(work, { recursive: true });
const env = { ...process.env };
env.MOJULO_DATA_DIR ||= path.join(work, 'data');
env.MOJULO_OUTCOMES_DIR ||= path.join(env.MOJULO_DATA_DIR, 'outcomes');
mkdirSync(env.MOJULO_OUTCOMES_DIR, { recursive: true });
const call = (tool, args) => {
  const res = runJson(env, ['scripts/mcp-stdio.mjs', 'call', tool, '--json', JSON.stringify(args)]);
  if (res.ok === false) throw new Error(`${tool}: ${res.error}`);
  return res;
};

// a page's own named shots, and the one to shoot from: the first of `prefer` it names, else its first
const shotOf = (page, prefer) => {
  const src = readFileSync(page, 'utf8');
  const shots = [...src.matchAll(/"name":"([a-z0-9-]+)","pos":(\[[^\]]*\]),"target":(\[[^\]]*\]),"vfov":([\d.]+)/g)].map((m) => ({ name: m[1], pos: JSON.parse(m[2]), target: JSON.parse(m[3]), vfov: Number(m[4]) }));
  const shot = prefer.map((n) => shots.find((s) => s.name === n)).find(Boolean) ?? shots[0];
  if (!shot) throw new Error(`${page}: no named shot`);
  return shot;
};
const shoot = async (ref, manifest, title, prefer, out) => {
  call('create_sketch', { ref, title, manifest });
  call('export_model', { ref, format: 'html' });
  const page = path.join(env.MOJULO_OUTCOMES_DIR, ref, 'world.html'), shot = shotOf(page, prefer);
  await captureShot(page, out, { width: 640, height: 360, shot: shot.name, camera: shot });
  console.log(ref, shot.name);
  return out;
};
// tiles of 1280 × 720 (dpr 2) laid `cols` across, a thin dark gutter
const tile = (tiles, cols, sheet) => {
  const inputs = tiles.flatMap((t) => ['-i', t]), W = 'w0', H = 'h0';
  const pad = tiles.map((_, i) => `[${i}:v]scale=1280:720,pad=1288:728:4:4:color=0x111111[t${i}]`).join(';');
  const at = tiles.map((_, i) => [Array.from({ length: i % cols }, () => W).join('+') || '0', Array.from({ length: Math.floor(i / cols) }, () => H).join('+') || '0'].join('_')).join('|');
  const stack = `${tiles.map((_, i) => `[t${i}]`).join('')}xstack=inputs=${tiles.length}:layout=${at},scale=${cols * 644}:-2[out]`;
  const r = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-loglevel', 'error', '-y', ...inputs, '-filter_complex', `${pad};${stack}`, '-map', '[out]', '-q:v', '3', sheet], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`ffmpeg failed to tile ${sheet}`);
  console.log(sheet);
};

// 1. the range: a world a sentence
const range = [];
for (const [id, words] of WORLDS) range.push(await shoot(`range_${id}`, { kind: 'geocube', words }, words, PREFER, path.join(work, `${id}.png`)));
tile(range, 3, path.join(work, 'geocube-range.jpg'));

// 2. the scales: one cube's island, its town and a room
export const SCALES = [['land', 'wide'], ['town', 'street'], ['room', 'set']];
const scales = [];
for (const [show, at] of SCALES) scales.push(await shoot(`scale_${show}`, { kind: 'geocube', cube: 'island-noon', show }, `island-noon · ${show}`, [at], path.join(work, `scale-${show}.png`)));
tile(scales, 3, path.join(work, 'geocube-scales.jpg'));
