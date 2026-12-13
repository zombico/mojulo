// node scripts/spikes/jericho/movement.mjs [output.html]
// Replay identical controls through two independent worlds, then inspect the rendered rigs.
import fs from 'node:fs';
import { comparison } from './movement-view.mjs';
import { registerMojuloLoader } from '../../register-loader.mjs';
await registerMojuloLoader();
process.env.SQLITE_PATH ??= ':memory:';
const { infiltrationRoom } = await import('../../../lib/graph/gameworld/infiltration-room.js');
const { heroFigure } = await import('../../../lib/graph/worlds/world-scene.js');
const { heroGaitFit } = await import('../../../lib/graph/playscape/player.js');
const { composeLive } = await import('../../../lib/graph/worlds/controllable/compose.js');
const { emitThreeWorld } = await import('../../../lib/graph/scene/scene-three.js');
const { hero } = JSON.parse(fs.readFileSync(new URL('cast.json', import.meta.url)));
const CW = composeLive();
const rooms = [null, hero.moves.movement].map(movement =>
  infiltrationRoom({ name: 'Steel Serpents', feel: 'steel-serpents' },
    { refs: { hero: 'coral' }, ...hero.moves, movement }).manifest);
const { cast, outfit, palette, hair, clips } = hero.mint.spec;
const keys = ['idle', 'forward', 'walk', 'turn', 'strafe', 'crouch_idle', 'crouch_walk', 'prone_idle', 'prone_crawl', 'dodge_roll'];
const source = rooms[0].figures.hero;
const rig = await heroFigure('hero', {
  hero: { cast, outfit, palette, hair, clips, motion: { sprint: true, rollForward: true } },
  library: source.library, clips: Object.fromEntries(keys.map(k => [k, source.clips[k]])),
}, { grade: 'play' });
const figures = {}, entities = [], tracks = [];
for (const [i, room] of rooms.entries()) {
  const id = i ? 'after' : 'before';
  const f = figures[id] = { ...rig, clips: Object.fromEntries(keys.map(k => [k, rig.clips[room.figures.hero.clips[k]] || rig.clips[k]])) };
  const e = room.entities.find(e => e.id === 'hero');
  e.transform = { heading: 0, pos: [0, 0, 0] };
  if (e.rule.gaitFit) Object.assign(e.rule, heroGaitFit(f, e.body.scale ?? 1, e.rule));
  const w = CW.createWorld({ entities: [e], camera: { rule: 'follow', target: e.id } });
  w.pilotId = e.id;
  const frames = [];
  tracks.push(frames);
  entities.push({ id, body: { type: 'figure-rig', figure: id }, transform: structuredClone(e.transform),
    rule: { type: 'static', stance: e.rule.stance } });
  for (let n = 0; n < 720; n++) {
    w.camera.camYaw = 0;
    const forward = n >= 30 && n < 120 ? 1 : n >= 165 && n < 212 ? -1
      : n >= 212 && n < 263 || n >= 322 && n < 390 || n >= 465 && n < 539 ? 1 : 0;
    const crouch = n === 292 || n >= 404 && n < 436 || n === 556 || n === 597;
    CW.stepWorld(w, { forward, crouch, dive: n === 636 }, 1 / 60, { ground: () => 0 });
    const p = w.byId.hero;
    frames.push([p.transform.pos[0], p.transform.pos[1], p.transform.heading, p.moving ? p.locomotion : 'idle',
      p.gaitPhase || 0, p.gaitBlend, p.tumble?.angle || 0, p.tumble?.rise || 0]);
  }
}
const html = emitThreeWorld({ title: 'Steel Serpents · Movement rehearsal', entities, figures,
  camera: { rule: 'follow', target: 'after' }, inline: true, walk: true, hud: false, spin: false,
  bg: '#142733', viewBox: { width: 1280, height: 720 } });
// Replace only the normal animation loop. Keep the page's real renderer and bone mixer.
const loop = '} else __mojLoop((t) => {';
if (!html.includes(loop)) throw new Error('Movement rehearsal needs the controllable page loop');
const run = `(${comparison.toString()})({THREE,renderer,scene,camera,world:__world,bodies:__bodies,sync:__syncEntity},${JSON.stringify(tracks)})`;
fs.writeFileSync(process.argv[2] || 'movement.html', html.replace(loop, () => `} else { ${run} }
if (false) __mojLoop((t) => {`));
process.exit();
