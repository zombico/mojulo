// A short melee opening, rehearsed through the street's player buttons.
// The host runs the authors. The page receives their inputs and outcomes only.
import { streetOf, stepStreet } from './brawl-crowd.js';
import { newReader, readButtons } from './brawl-moves.js';
import { brawlHash } from './brawl-core.js';

// Call on a freshly built street. Marks are millimetres on its belt.
export function markOpening(room, marks) {
  const { s, ctx, mind } = room;
  const [near, far] = ctx.belt.depth;
  if (s.f || !Array.isArray(marks) || marks.length !== s.bodies.length ||
      mind.waves.length !== 1 || mind.waves[0].screen !== 0 ||
      !ctx.belt.screens[0].gate || mind.waves[0].boss || s.bodies[0].side !== 'player' ||
      s.bodies.slice(1).some(p => p.side !== 'crowd' || p.wv !== 0)) {
    throw Error('Use one player, one held opening wave and one mark per body.');
  }
  for (const m of marks) {
    if (!Array.isArray(m) || m.length !== 2 || !m.every(Number.isInteger) ||
        m[0] < 0 || m[0] > ctx.belt.screens[0].length * 1000 || m[1] < near * 1000 || m[1] > far * 1000) {
      throw Error('Opening marks must be [along, across] in mm inside the first screen.');
    }
  }
  s.bodies.forEach((p, i) => {
    const [x, z] = marks[i];
    Object.assign(p, { x, z, face: !i || x < marks[0][0] ? 1 : -1, gone: 0, st: 'stand', sf: 0 });
  });
  mind.begun = 0;
  mind.entered = s.bodies.length - 1;
  return room;
}

export function openingOf(yard, marks, fighter) {
  const { recipe, style } = yard.roster[fighter];
  return markOpening(streetOf({ belt: yard.belt, players: [{ recipe, style }],
    waves: yard.street.waves, lives: yard.street.lives, things: yard.things }), marks);
}

export function contactButtons(code) {
  return { x: (code & 3) - 1, z: ((code >> 2) & 3) - 1, a: (code >> 4) & 1,
    h: (code >> 5) & 1, j: (code >> 6) & 1, s: (code >> 7) & 1 };
}

function pack({ x = 0, z = 0, a, h, j, s }) {
  if (![x,z].every(k => [-1,0,1].includes(k))) throw Error('Use -1, 0 or 1 on each axis.');
  return (x+1) | ((z+1)<<2) | (!!a<<4) | (!!h<<5) | (!!j<<6) | (!!s<<7);
}

const seen = ({id,x,z,y,face,st,mv,hp,ko,gone}) => ({id,x,z,y,face,st,mv,hp,ko,gone});

export function runOpening(yard, marks, fighter, policy, frames = 720) {
  return rehearseStreet(openingOf(yard, marks, fighter), fighter, policy, frames);
}

export function rehearseStreet(initial, fighter, policy, frames, observe) {
  let room = initial, reader = newReader(), clear = null;
  const start = room.s.bodies.map(b => b.hp), memo = {}, inputs = [], contacts = [];
  for (let t = 0; t < frames; t++) {
    const [p,...foes] = room.s.bodies.map(seen);
    const code = pack(policy({ t, p, foes, memo }) || {});
    inputs.push(code);
    const [pad,next] = readButtons(reader, contactButtons(code), room.s.bodies[0], room.ctx.fighters[room.s.bodies[0].fi]);
    reader = next;
    room = stepStreet(room, [pad]);
    if (observe) observe(room);
    for (const e of room.s.events) {
      if (['counter','hit','throw'].includes(e.t)) {
        const actor = room.s.bodies[e.p], target = room.s.bodies[e.d];
        contacts.push({ frame: t+1, type: e.t, from: e.p, to: e.d, move: e.kind === 'shot' ? 'shot' : actor.mv || e.kind || e.t,
          damage: e.dmg ?? null, depth: Math.abs(actor.z-target.z), point: [e.x,e.z,e.y] });
      }
    }
    if (clear === null && room.s.bodies.slice(1).every(b => b.ko)) clear = t+1;
  }
  const hp = room.s.bodies.map(p => Math.max(0,p.hp));
  return { fighter, inputs, contacts, clear, hp, loss: start.map((v,i) => v-hp[i]), hash: brawlHash(room.s) };
}

export function withStreetContacts(yard, { marks, plans, frames = 720 }) {
  if (!yard.street || yard.street.play === 'gun' || yard.street.tune || yard.street.scenes ||
      yard.roster.some(r => r.power) || !Number.isInteger(frames) || frames < 1 || frames > 3600 ||
      !Array.isArray(plans) || !plans.length) throw Error('Use a plain melee street, plans and 1–3600 frames.');
  const starts = yard.roster.map((_,i) => openingOf(yard, marks, i));
  const studies = plans.map(({ name, title, intent, contrast, fighter, play, control, revision }) => {
    if (!Number.isInteger(fighter) || !yard.roster[fighter]) throw Error('Choose a roster entry.');
    const run = (i, fn) => rehearseStreet(starts[i], i, fn, frames);
    const original = run(fighter, play);
    const rows = yard.roster.map((_,i) => ({
      play: i === fighter ? original : run(i, play),
      control: run(i, control),
      ...(i === fighter ? {} : { fixed: run(i, ({t}) => contactButtons(original.inputs[t])) }),
    }));
    if (revision) {
      const i = revision.fighter;
      if (!Number.isInteger(i) || !rows[i]) throw Error('Choose a roster entry to revise.');
      rows[i].revision = { ...run(i,revision.play), intent: revision.intent };
    }
    return { name, title, intent, contrast, fighter, rows };
  });
  return { ...yard, contacts: { marks, frames, studies } };
}
