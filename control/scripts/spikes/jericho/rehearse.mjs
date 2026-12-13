// Steel Serpents rehearsal set. Use the laid scene, actors, props, wardrobe and the actual scene runner.
// Skip the rest of the island, combat rules, room material bake and high-detail face generation.
import { heroFigure } from '../../../lib/graph/worlds/world-scene.js';
import { exchangeTakes } from '../../../lib/graph/shoot/exchange-poses.js';
import { lowerPlay } from '../../../lib/graph/playscape/ui/direction.js';

export async function rehearse(m) {
  const figures = {};
  for (const [name, exchange] of exchangeTakes(m)) {
    const { cast, palette, hair, outfit, headgear } = m.figures[name].hero;
    const hero = { cast, palette, hair, outfit, headgear };
    const { library, clips } = m.figures[name];
    const moves = Object.fromEntries(
      ['walk', 'idle', 'forward', 'sprint', 'strafe'].filter((k) => clips?.[k]).map((k) => [k, clips[k]]),
    );
    figures[name] = await heroFigure(name, { hero, library, clips: moves }, { grade: 'play', exchange });
  }
  const entities = m.entities.filter(
    (e) => figures[e.body?.figure] || ['keycard', 'krait-prop', 'lift-leaf-a', 'lift-leaf-b'].includes(e.id),
  );
  for (const e of entities) {
    if (!e.body.figure) continue;
    e.body = { type: 'figure-rig', figure: e.body.figure };
    e.transform.pos[2] = 0;
    if (e.id === 'hero') {
      e.rule = { type: 'walk', speed: 4 };
      delete e.weapon;
    }
  }
  const events = lowerPlay(m, { player: 'hero' });
  function box(x, y, z, w, d, h, color) {
    entities.push({
      id: 'set-' + entities.length,
      rule: { type: 'static' },
      transform: { pos: [x, y, z], heading: 0 },
      body: { type: 'mesh', shape: 'box', size: [w, d, h], marker: false, color },
    });
  }
  box(101, 51, -0.11, 26, 19, 0.2, '#304252');
  for (let x = 89; x <= 113; x += 2) {
    box(x, 51, -0.01, 0.016, 19, 0.01, '#162535');
    for (const y of [44, 57]) {
      box(x, y, 2, 1.98, 0.25, 4, '#213443');
      box(x, y, 1, 1.98, 0.32, 0.11, '#a06839');
      box(x, y, 2.8, 1.84, 0.33, 0.07, '#a5dddd');
    }
  }
  for (let y = 44; y <= 58; y += 2) {
    box(101, y, -0.01, 26, 0.016, 0.01, '#162535');
    for (const x of [90, 112]) {
      box(x, y, 2, 0.3, 1.98, 4, '#162431');
      box(x, y, 1.6, 0.49, 1.77, 1.9, '#203643');
      box(x, y, 2.32, 0.52, 1.6, 0.05, '#6fc1ca');
    }
  }
  // Frame the moving lift leaves so the exit reads even on the bare rehearsal set.
  for (const x of [92.39, 96.01]) {
    box(x, 55.1, 1.4, 1.8, 0.16, 2.8, '#182837');
    box(x, 55, 1.48, 1.62, 0.08, 0.09, '#946142');
  }
  box(94.2, 55.1, 2.81, 5.42, 0.18, 0.42, '#162431');
  box(94.2, 55, 2.76, 1.58, 0.04, 0.055, '#9cdddb');
  box(94.2, 56.71, 1.4, 3.6, 0.12, 2.8, '#0b1722');
  return {
    title: 'Steel Serpents · Hidden Jericho · Rehearsal',
    camera: m.camera,
    entities,
    events,
    figures,
    pilot: 'hero',
    bg: '#213442',
    viewBox: { width: 1280, height: 720 },
  };
}
