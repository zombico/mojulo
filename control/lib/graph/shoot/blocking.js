import { streamOf } from '../city/plan/dice.js';
import { delivery } from './performance.js';
import { direct } from './director.js';
import { READ_PAD } from '../persona/read.js';
import { WALK, TURN, LOOK } from '../actor/scene.js';

const round = (x) => Math.round(x * 1000) / 1000;
// Entry in local stage coordinates. x points away from the viewer.
// Reserve room for the approach, turn and reaction even on a four-second cut.
export function approach(intent) {
  const random = streamOf(intent.seed ?? 0, 'blocking', intent.event);
  const yaw =
    ({ 'boss-entrance': 0.18, discovery: 0.88, transformation: 0.52, victory: 1.1 }[intent.event] + random() * 0.18) *
    (random() < 0.5 ? -1 : 1);
  const metres = Math.min(
    1.3 + random() * 0.65,
    ((intent.duration ?? 8) - READ_PAD.lead - READ_PAD.tail - 2 * TURN - LOOK - 0.2) * WALK,
  );
  return [round(-metres * Math.cos(yaw)), round(metres * Math.sin(yaw))];
}

export function stageOrder(intent, cast) {
  const [observer, lead] = cast;
  const [dx, dy] = approach(intent);
  const marks = Object.fromEntries(
    cast.map((w, i) => [w + '-mark', i === 0 ? [-1, 0] : i === 1 ? [round(1 - dx), -dy] : [-1.5, 1.6 * (i - 1)]]),
  );
  let mark = 'arrival';
  while (cast.includes(mark)) mark += '-x';
  marks[mark] = [1, 0];
  const hold = (intent.duration ?? 8) - READ_PAD.lead - READ_PAD.tail - LOOK - 2 * TURN - Math.hypot(dx, dy) / WALK;
  const pause = intent.performance ? Math.min(hold - 0.1, delivery(intent).delay) : 0;
  return {
    marks,
    script: [
      observer + ' looks at ' + lead + '.',
      ...(pause > 0 ? [lead + ' waits ' + pause.toFixed(3) + ' seconds.'] : []),
      lead + ' crosses to ' + mark + '.',
      lead + ' turns to ' + observer + '.',
      observer + ' waits ' + (hold - pause).toFixed(3) + ' seconds.',
    ].join('\n'),
  };
}

// Bind at level assembly, when the actual NPC stand and stage heading are known.
export function stageLive(intent, stand, heading, anchor, others) {
  const [dx, dy] = approach(intent),
    c = Math.cos(heading),
    s = Math.sin(heading);
  const at = stand.at;
  const candidates = [1, 0.65, 0.4].flatMap((k) =>
    [dy, -dy].map((y) => [round(at[0] + k * (dx * c - y * s)), round(at[1] + k * (dx * s + y * c))]),
  );
  const clear = (p) => [anchor, ...others].every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= 0.85);
  const to = candidates.find(clear);
  if (!to) return null;
  const face = round((Math.atan2(anchor[1] - to[1], anchor[0] - to[0]) * 180) / Math.PI);
  const who = stand.id;
  const shots = direct(intent, ['hero', who]);
  const speed = round(
    Math.max(
      WALK * (intent.performance ? delivery(intent).pace : 1),
      Math.hypot(dx, dy) / (shots[0].for + shots[1].for - 0.25),
    ),
  );
  return { who, to, face, speed, then: 'stay', find: true };
}
