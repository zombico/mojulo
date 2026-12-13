// node scripts/spikes/jericho/movement.mjs [output.html]
// Replay identical controls through two independent worlds, then inspect the rendered rigs.
import fs from 'node:fs';
import { comparison } from './movement-view.mjs';
import { registerMojuloLoader } from '../../register-loader.mjs';
await registerMojuloLoader();
process.env.SQLITE_PATH ??= ':memory:';
const { infiltrationRoom } = await import('../../../lib/graph/gameworld/infiltration-room.js');
const { heroFigure } = await import('../../../lib/graph/worlds/world-scene.js');
const { heroGaitFit, traversalKeys } = await import('../../../lib/graph/playscape/player.js');
const { composeLive } = await import('../../../lib/graph/worlds/controllable/compose.js');
const { emitThreeWorld } = await import('../../../lib/graph/scene/scene-three.js');
const { hero } = JSON.parse(fs.readFileSync(new URL('cast.json', import.meta.url)));
const CW = composeLive();
const parkour = process.argv.includes('--parkour');
const course = [
  { min: [3,-2,0], max: [3.55,2,0.95] },
  { min: [3,-2,0], max: [8,2,1.85] },
  { min: [3,-2,0], max: [8,2,3.2] },
];
function station(e, index) {
  const box = course[index], start = index === 2 ? [2.5, 0.75, 2.5] : [0,0,0];
  const w = CW.createWorld({ entities: [{ ...e, transform: { pos: start, heading: 0 } }],
    camera: { rule: 'follow', target: e.id }, colliders: [box] });
  w.pilotId = e.id;
  return w;
}
function traverse(w, n, index) {
  const { min, max } = course[index];
  const forward = index === 0 ? n >= 12 && n < 85 : index === 1 && n >= 12 && n < 98;
  const strafe = index === 2 && n >= 60 && n < 133 ? 1 : 0;
  CW.stepWorld(w, { forward: +forward, strafe, dive: index === 2 && n === 165 }, 1/60,
    { ground: ([x,y,z]) => x>=min[0] && x<=max[0] && y>=min[1] && y<=max[1] && z>=max[2]-1e-6 ? max[2] : 0 });
}
const rooms = [null, hero.moves.movement].map(movement =>
  infiltrationRoom({ name: 'Steel Serpents', feel: 'steel-serpents' },
    { refs: { hero: 'coral' }, ...hero.moves, movement }).manifest);
const { cast, outfit, palette, hair, clips } = hero.mint.spec;
const keys = ['idle', 'forward', 'walk', 'turn', 'strafe', 'crouch_idle', 'crouch_walk', 'prone_idle', 'prone_crawl', 'dodge_roll'];
if (parkour) keys.push('vault','mantle','hang','shimmy');
const source = rooms[0].figures.hero;
const rig = await heroFigure('hero', {
  hero: { cast, outfit, palette, hair, clips, motion: { sprint: true, rollForward: true, ...(parkour ? { speedVault: true } : {}) } },
  library: source.library, clips: Object.fromEntries(keys.map(k => [k, source.clips[k]])),
}, { grade: 'play' });
const figures = {}, entities = [], tracks = [];
for (const [i, room] of rooms.entries()) {
  const id = i ? 'after' : 'before';
  const f = figures[id] = { ...rig, clips: Object.fromEntries(keys.map(k => [k, rig.clips[room.figures.hero.clips[k]] || rig.clips[k]])) };
  const e = room.entities.find(e => e.id === 'hero');
  e.transform = { heading: 0, pos: [0, 0, 0] };
  if (parkour) traversalKeys(f, e.rule);
  if (e.rule.gaitFit) Object.assign(e.rule, heroGaitFit(f, e.body.scale ?? 1, e.rule));
  let w = CW.createWorld({ entities: [e], camera: { rule: 'follow', target: e.id } });
  w.pilotId = e.id;
  const frames = [];
  tracks.push(frames);
  entities.push({ id, body: { type: 'figure-rig', figure: id }, transform: structuredClone(e.transform),
    rule: { type: 'static', stance: e.rule.stance } });
  for (let n = 0; n < 720; n++) {
    const index = n < 180 ? 0 : n < 420 ? 1 : 2;
    const tick = n - [0,180,420][index];
    if (parkour && !tick) w = station(e,index);
    w.camera.camYaw = 0;
    const forward = n >= 30 && n < 120 ? 1 : n >= 165 && n < 212 ? -1
      : n >= 212 && n < 263 || n >= 322 && n < 390 || n >= 465 && n < 539 ? 1 : 0;
    const crouch = n === 292 || n >= 404 && n < 436 || n === 556 || n === 597;
    if (parkour) traverse(w,tick,index);
    else CW.stepWorld(w, { forward, crouch, dive: n === 636 }, 1 / 60, { ground: () => 0 });
    const p = w.byId.hero;
    frames.push([p.transform.pos[0], p.transform.pos[1], p.transform.heading, p.moving ? p.locomotion : 'idle',
      p.gaitPhase || 0, p.gaitBlend, p.tumble?.angle || 0, p.tumble?.rise || 0, p.transform.pos[2]]);
  }
}
const html = emitThreeWorld({ title: 'Steel Serpents · Movement rehearsal', entities, figures,
  camera: { rule: 'follow', target: 'after' }, inline: true, walk: true, hud: false, spin: false,
  bg: '#142733', viewBox: { width: 1280, height: 720 } });
// Replace only the normal animation loop. Keep the page's real renderer and bone mixer.
const loop = '} else __mojLoop((t) => {';
if (!html.includes(loop)) throw new Error('Movement rehearsal needs the controllable page loop');
const run = `(${comparison.toString()})({THREE,renderer,scene,camera,world:__world,bodies:__bodies,sync:__syncEntity,course:${JSON.stringify(parkour ? course : null)}},${JSON.stringify(tracks)})`;
fs.writeFileSync(process.argv.slice(2).find(a => !a.startsWith('--')) || (parkour ? 'parkour.html' : 'movement.html'), html.replace(loop, () => `} else { ${run} }
if (false) __mojLoop((t) => {`));
process.exit();
