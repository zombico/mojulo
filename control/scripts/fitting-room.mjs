// node scripts/fitting-room.mjs [output.html] [casual,biker,...] [shonen-high,maki/toji,...] [--walk]
// node scripts/fitting-room.mjs Builds.html --cast   (casual outfit, adult anime styles)
// node scripts/fitting-room.mjs Stands.html --cast --posture
// Offline review. Every build is compiled once, then sampled on the production rig.
import { registerMojuloLoader } from './register-loader.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
await registerMojuloLoader();
const { heroRecord, expandLayeredManifest } = await import('@/lib/mcp/tools/layered.js');
const { SEEDED_OUTFITS } = await import('@/lib/graph/outfit/styles.js');
const { OUTFIT_LAWS_VERSION } = await import('@/lib/graph/outfit/principles.js');
const load = name => import('@/lib/graph/polygonizer/' + name + '.js');
const { compileLayered } = await load('station-loft');
const { validateRig, bindLayered } = await load('station-loft-rig');
const { poseLayered, resolveGesture } = await load('hero-gesture');
const { DEFAULT_CORE } = await load('hero-form');
const { dressSilhouette } = await load('dress-silhouette');
const { heroFieldPaint } = await load('hero-emblem');
const { fieldPaintOf, fieldColours } = await load('field-paint');
const { heroLocomotion, motionPlan, stampHeroMotion } = await load('hero-motion');
const walkFrames = process.argv.includes('--walk') ? 24 : 0;
const posture = process.argv.includes('--posture');
const poses = posture ? { Relaxed: 'relaxed', Proud: 'proud', Reserved: 'reserved', Rest: null } : {
  Idle: null,
  Stride: { support: 'both', stagger: -.74, crouch: .23, heelL: -32,
    armR: { x: .25, y: -.65, z: -.72 }, armL: { x: -.25, y: .65, z: -.72 }, hinge: 9 },
  Crouch: { stance: 1.55, crouch: .65, hinge: 16 },
  Reach: { armR: { x: .45, y: .08, z: .89 }, armL: { x: -.45, y: .08, z: .89 } },
};

const castMode = process.argv.includes('--cast');
function capture(style, cast, animeBody, laws, animeStyle = 'modern-anime', build = animeBody) {
  const [female, male = female] = animeBody.split('/');
  const hero = heroRecord({ head: 'anime', cast, animeStyle,
    ...(animeBody ? { animeBody: cast === 'male' ? male : female } : {}),
    hair: cast === 'female' ? 'bob' : 'textured-crop', outfit: { type: 'outfit', style, laws, language: { head: false } } });
  // Compare with the stored Shonen High and Z-Fighter stamps before the shared finish.
  if (castMode && laws === 9 && animeStyle !== 'modern-anime') delete hero.animeStyleResolved.bodyContour;
  const { recipe, plan } = expandLayeredManifest({ kind: 'layered', hero });
  const mesh = compileLayered(recipe), R = validateRig(recipe.rig), skin = bindLayered(mesh, recipe, R);
  const { parts, palette } = recipe;
  // Carry authored field prints through the pose by their rest barycentrics.
  // The original mesh count stays separate from any triangles for the print.
  const fields = heroFieldPaint({ hero, recipe });
  const paint = fieldPaintOf(mesh, fields);
  const tones = { ...palette, ...fieldColours(fields) };
  const faces = [], groups = [], extra = [];
  mesh.faces.forEach((face, i) => {
    const cells = paint?.cut(i);
    if (!cells) { faces.push(face); groups.push(mesh.groups[i]); return; }
    for (const { ring, group } of cells) {
      const ids = ring.map(({ w }) => mesh.vertices.length + extra.push({ face, w }) - 1);
      for (let j = 2; j < ids.length; j++) {
        faces.push([ids[0], ids[j-1], ids[j]]);
        groups.push(group);
      }
    }
  });
  const samples = Object.values(poses).map(pose => typeof pose === 'string'
    ? resolveGesture(pose, cast, { core: hero.core ?? DEFAULT_CORE }) : pose);
  if (walkFrames) {
    const gait = motionPlan(stampHeroMotion({ walk: true })).walk;
    const walk = heroLocomotion(gait.spec, R, { tilt: gait.tilt });
    for (let i = 0; i < walkFrames; i++) samples.push(walk.fn(i / walkFrames));
  }
  const positions = samples.map(pose => {
    const vertices = pose ? poseLayered(mesh, recipe, pose, { R, skin }).mesh.vertices : mesh.vertices;
    const points = vertices.flat();
    for (const { face, w } of extra) for (let k = 0; k < 3; k++) {
      points.push(w.reduce((sum, weight, j) => sum + weight * vertices[face[j]][k], 0));
    }
    return new Int16Array(points.map(x => {
      if (!Number.isFinite(x) || Math.abs(x) > 3.2767) throw Error('Coordinate out of range');
      return Math.round(x * 10000);
    }));
  });
  // Fourth byte marks body geometry beneath a physical piece, even if painted.
  const shin = parts.bottomShin_shankR;
  const height = ring => {
    const points = Object.values(ring.points);
    return points.reduce((sum, p) => sum + p[2], 0) / points.length;
  };
  const knee = height(parts.shankR.stations[0]);
  const boot = height(parts.bootShaft_shankR?.stations[0] ?? parts.shankR.stations[1]);
  const hem = shin ? height(shin.stations.at(-1)) : Infinity;
  const colors = new Uint8Array(faces.length * 4);
  faces.forEach(([v], i) => {
    if (v >= mesh.vertices.length) v = extra[v - mesh.vertices.length].face[0];
    const part = mesh.provenance[v].part;
    const hex = tones[groups[i]] || parts[part]?.tint || '#999999';
    const rgb = parseInt(hex.slice(1), 16);
    const under = (part === 'pelvis' && parts.bottomSeat_pelvis)
      || (/^thigh[RL]$/.test(part) && parts['bottomLeg_' + part])
      || (/^shank[RL]$/.test(part) && mesh.vertices[v][2] > hem)
      || (/^(bust|pectoral)[RL]$/.test(part) && parts.top_torso)
      || (part === 'torso' && parts.top_torso);
    colors.set([rgb >> 16, rgb >> 8, rgb, under ? 1 : 0], i * 4);
  });
  const indices = new Uint32Array(faces.flat());
  const bytes = Buffer.concat([...positions, indices, colors].map(a => Buffer.from(a.buffer)));
  return { style: castMode ? animeStyle : style, cast, animeBody: build, laws, knee, boot, fit: dressSilhouette(recipe), hip: parts.pelvis.stations.find(s => s.id === 'st2').points.front[2],
    joined: plan.garments?.some(p => p.joinSeat), n: mesh.vertices.length + extra.length, count: faces.length, base: mesh.faces.length,
    data: gzipSync(bytes, { level: 3 }).toString('base64') };
}
const [file = 'Fitting-Room.html', selection, builds] = process.argv.slice(2).filter(arg => arg !== '--walk' && arg !== '--cast' && arg !== '--posture');
const cards = selection?.split(',') ?? Object.keys(SEEDED_OUTFITS);
const models = [];
if (castMode) {
  const { animeBodyChoices } = await load('anime-bodies');
  const female = animeBodyChoices('female'), male = animeBodyChoices('male');
  for (const [look, native] of [['shonen-high', 'lean'], ['z-fighter', 'strong'], ['modern-anime', null]]) {
    for (const build of ['default', 'lean', 'athletic', 'strong', 'powerhouse']) {
      if (build === native) continue;
      const pair = build === 'default' ? '' : female[build] + '/' + male[build];
      const label = pair ? build + ' · ' + (female[build] === male[build] ? female[build] : pair) : native ? 'default · ' + native : 'default';
      for (const cast of ['female', 'male']) {
        console.error(look, label, cast);
        models.push(capture('casual', cast, pair, OUTFIT_LAWS_VERSION, look, label));
        if (!posture && look !== 'modern-anime') models.push(capture('casual', cast, pair, 9, look, label));
      }
    }
  }
} else {
  for (const style of cards) if (!Object.hasOwn(SEEDED_OUTFITS, style)) throw Error('Unknown card ' + style);
  const compare = ['casual', 'biker', 'yoga'];
  const pairs = style => builds?.split(',') ?? (compare.includes(style) ? ['shonen-high', 'maki/toji'] : ['shonen-high']);
  for (const style of cards) for (const animeBody of pairs(style)) for (const cast of ['female','male']) {
    for (const laws of [OUTFIT_LAWS_VERSION, 8]) {
      if (laws === 8 && (posture || !compare.includes(style))) continue;
      console.error(style, animeBody, cast, laws);
      models.push(capture(style, cast, animeBody, laws));
    }
  }
}
const html = readFileSync(new URL('./fitting-room.html', import.meta.url), 'utf8');
writeFileSync(file, html.replace('/*MODELS*/', () => JSON.stringify({ poses: Object.keys(poses), walkFrames, castMode, models }).replaceAll('<', '\\u003c')));
