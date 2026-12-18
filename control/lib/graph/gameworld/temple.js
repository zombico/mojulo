import { slashPlan, alignGrip } from '../versus/slash.js';
import { gameBody } from './game-bodies.js';
import { spar, transfer } from '../versus/wargod-3d.js';
import { profiles } from '../versus/pressure.js';
import { groundfall, knee } from '../versus/groundfall.js';
import { collisions } from '../versus/contact.js';
export const disciplines = {
  hands: ['Wargod', 'Physical combat', 'Frame contact and foot support'],
  sword: ['Wargod', 'Sword and shield', 'Two-hit strings with shield rebounds'],
  spell: ['Archmage', 'Spellcasting', 'Channel, release and ward'],
  seal: ['Sage', 'Elemental technique', 'Seal, footwork and palm contact'],
};
const styles = ['Sentinel', 'Duelist', 'Conqueror', 'Dancer'];
const options = {
  art: ['inspired', 'freestyle', 'wild', 'realistic'],
  discipline: Object.keys(disciplines),
  student: styles,
  instructor: styles,
  body: ['realistic', 'muscular', 'comic'],
  genre: ['grounded', 'heroic', 'duel'],
};
const defaults = {
  art: 'freestyle',
  discipline: 'hands',
  student: 'Sentinel',
  instructor: 'Dancer',
  body: 'realistic',
  genre: 'grounded',
  rank: 2,
  sidestep: 210,
  range: 0,
  tempo: 1,
  brace: 1,
  effect: 1,
  weights: [0, 0, 0, 0],
  name: 'First school',
};
export function templeRecipe(input = {}) {
  const r = { ...defaults, ...input };
  for (const k of Object.keys(r)) if (!Object.hasOwn(defaults, k)) throw Error('Unknown field ' + k);
  for (const [k, values] of Object.entries(options)) if (!values.includes(r[k])) throw Error('Invalid ' + k);
  if (
    ![0.75, 1, 1.25].includes(r.brace) ||
    ![0.75, 1, 1.25].includes(r.effect) ||
    ![0, 1, 2].includes(r.rank) ||
    ![0, 210, 390].includes(r.sidestep) ||
    ![-60, 0, 120].includes(r.range) ||
    ![0.75, 1, 1.25].includes(r.tempo)
  )
    throw Error('Invalid trial settings');
  if (
    typeof r.name !== 'string' ||
    r.name.length > 48 ||
    !Array.isArray(r.weights) ||
    r.weights.length !== 4 ||
    !r.weights.every((v) => Number.isInteger(v) && Math.abs(v) <= 9)
  )
    throw Error('Invalid instructor');
  return { ...r, weights: [...r.weights] };
}
export function train(input, slot, delta) {
  const r = templeRecipe(input);
  if (![0, 1, 2, 3].includes(slot) || ![-1, 1].includes(delta)) throw Error('Invalid feedback');
  r.weights[slot] = Math.max(-9, Math.min(9, r.weights[slot] + delta));
  return r;
}
export function templeContext(room, input) {
  const r = templeRecipe(input);
  return {
    schema: 'temple/1',
    recipe: r,
    chief: disciplines[r.discipline][0],
    source: room.hero,
    stage: room.stage,
    art: room.arsenal?.art ?? null,
    body: room.hero === 'own' ? null : gameBody(r.body, 'hero'),
    hero: room.hero === 'own' ? (room.manifest?.entities?.[0]?.id ?? null) : null,
  };
}
const plus = (a, b) => a.map((v, i) => v + b[i]),
  minus = (a, b) => a.map((v, i) => v - b[i]),
  scale = (a, t) => a.map((x) => x * t),
  blend = (a, b, t) => plus(a, scale(minus(b, a), t));
const clamp = (x) => Math.max(0, Math.min(1, x)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const arm = alignGrip;
function arts(pair, r) {
  const spell = r.discipline === 'spell',
    step = spell ? 0 : 0.28;
  const tracks = pair.map((d) => groundfall(d.frames, { travel: 0, spatial: true }));
  const gap = (spell ? 2970 : 1660) + r.range + (r.genre === 'duel' ? 80 : 0);
  const plan = [];
  for (let b = 0; b < 8; b++) {
    const lead = b % 2,
      sg = lead ? -1 : 1,
      slot = Math.floor(b / 2),
      height = slot % 2 ? 1180 : 1430;
    const ward = slot % 2 === 0,
      release = spell ? 30 : 34,
      impact = spell ? 51 : 40,
      states = [];
    let event = null,
      source,
      charge = 0;
    for (let u = 0; u < 80; u++) {
      const weave = smooth((u - 6) / 12) * (1 - smooth((u - 21) / 11)),
        extend = smooth((u - 20) / 15) * (1 - smooth((u - 51) / 18));
      const travel = spell ? 0 : Math.round(78 * smooth((u - 12) / 21) + 78 * smooth((u - 47) / 24));
      const row = pair.map((d, j) => {
        const active = j === lead,
          base = tracks[j][0].target;
        const phase = active ? travel : 78 * smooth((u - 20) / 20) + 78 * smooth((u - 49) / 24);
        const sign = j ? -1 : 1;
        const stride = active ? [0, step * 1000, 0] : [sign * r.sidestep, 0, 0];
        const shifted = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, plus(v, stride)]));
        const walk =
          Math.hypot(...stride) === 0
            ? { p: base, contacts: { L: true, R: true } }
            : phase <= 78
              ? transfer(base, shifted, phase / 78, active || sign < 0 ? 'L' : 'R')
              : transfer(shifted, base, (phase - 78) / 78, active || sign < 0 ? 'R' : 'L');
        const p = { ...walk.p };
        const toward = active ? extend : ward ? extend : 0;
        for (const s of ['L', 'R']) {
          const side = s === 'L' ? -1 : 1;
          const v = blend(base['fist' + s], [side * (spell ? 190 : 56), 346, spell ? 1360 : 1460], weave);
          const t = active
            ? spell
              ? [side * 155, 735, height]
              : s === 'R'
                ? [5, 785, height]
                : [-235, 155, 1220]
            : [side * 126, 447, 1440];
          arm(p, s, plus(blend(v, t, toward), minus(p.pelvisHub, base.pelvisHub)));
        }
        const dx = 0;
        const world = (v) => [sign * v[0] + dx, sign * (v[1] - gap * 0.5), v[2]];
        return {
          p: Object.fromEntries(Object.entries(p).map(([k, v]) => [k, world(v)])),
          gaze: j * Math.PI,
          contacts: walk.contacts,
        };
      });
      const a = row[lead],
        d = row[1 - lead],
        p = a.p;
      const hand = spell ? blend(p.fistL, p.fistR, 0.5) : p.fistR;
      if (u >= 6 && u < release && (spell || Math.hypot(...minus(p.fistL, p.fistR)) < 200)) charge++;
      if (u === release) source = hand;
      const power = r.effect * (r.genre === 'heroic' ? 1.3 : r.genre === 'duel' ? 0.85 : 1);
      const radius = (spell ? 118 : 90 + 405 * smooth((u - release) / 9)) * power;
      const center = spell && source ? plus(source, [0, sg * (u - release) * 114, 0]) : hand;
      if (!event && u >= release && u <= impact + 9 && (spell || charge >= 3)) {
        const shield = blend(d.p.fistL, d.p.fistR, 0.5);
        const dist = (v) => Math.hypot(...minus(center, v));
        const block = ward && dist(shield) < radius + 192;
        if (block || Math.min(dist(d.p.navel), dist(d.p.neckHub), dist(d.p.headBase)) <= radius + 165)
          event = { kind: block ? 'guard' : 'body', point: center, u };
      }
      row.fx = {
        spell,
        center,
        hand,
        charge,
        ward: ward ? blend(d.p.fistL, d.p.fistR, 0.5) : null,
        extend,
        radius,
        release,
      };
      if (spell && event && u >= event.u) row.fx.center = event.point;
      states.push(row);
    }
    plan.push({
      lead,
      move: spell ? 'Arc bolt' : 'Wind palm',
      key: 'fistR',
      gap,
      angle: 0,
      evade: r.sidestep,
      states,
      event,
    });
  }
  return plan;
}
export function runTemple(input, data) {
  const r = templeRecipe(input),
    pair = [data[r.rank][styles.indexOf(r.student)], data[2][styles.indexOf(r.instructor)]];
  const order = [0, 1, 2, 3].sort((a, b) => r.weights[b] - r.weights[a]);
  const mentor = pair[1];
  if (r.discipline === 'hands') {
    pair[1] = {
      ...mentor,
      moves: order.map((i) => mentor.moves[i]),
      frames: order.flatMap((i) => mentor.frames.slice(60 * i, 60 * i + 60)),
    };
  }
  const loads = pair.map((d) => ({
    ...profiles[d.w.style],
    brace: Math.min(1, r.brace * (r.genre === 'heroic' ? 0.42 : r.genre === 'duel' ? 0.94 : profiles[d.w.style].brace)),
  }));
  const plan =
    r.discipline === 'hands'
      ? spar(pair, { solid: true, loads, sidestep: r.sidestep, range: r.range })
      : r.discipline === 'sword'
        ? slashPlan(pair, r)
        : arts(pair, r);
  const trials = plan.map((d, i) => {
    let overlap = 0,
      drift = 0;
    for (let n = 0; n < d.states.length; n++) {
      const row = d.states[n],
        prev = n ? d.states[n - 1] : plan[(i + 7) % 8].states.at(-1);
      overlap = Math.max(overlap, collisions(row[0].p, row[1].p));
      for (let j = 0; j < 2; j++)
        for (const s of ['L', 'R'])
          if (row[j].contacts[s] && prev[j].contacts[s])
            drift = Math.max(drift, Math.hypot(...minus(row[j].p['toe' + s], prev[j].p['toe' + s])));
    }
    return {
      ...(d.cuts ? { cuts: d.cuts } : {}),
      actor: d.lead ? 'instructor' : 'student',
      move: d.move,
      result: d.event?.kind ?? 'miss',
      frame: d.event?.u ?? null,
      drift,
      overlap,
    };
  });
  return { r, pair, plan, order, trials };
}
export function graduate({ r, trials, order }) {
  const ready =
    trials.every((v) => v.overlap <= 1 && v.drift < 1) &&
    trials.some((t) => t.actor === 'student' && t.result !== 'miss');
  return {
    schema: 'temple/1',
    status: ready ? 'reviewable' : 'revise',
    recipe: r,
    chief: disciplines[r.discipline][0],
    order,
    body: gameBody(r.body, 'hero'),
    trials,
  };
}

// Opt-in solo weapon study. The versus sim retains its existing attack boxes.
export { weaponMotion } from '../versus/weapon-motion.js';
import { compileWeaponMotion } from '../versus/weapon-motion.js';
export function rehearseWeapon(input, data, weapon, options = {}) {
  const r = templeRecipe({ ...input, discipline: 'sword' });
  const pair = [data[r.rank][styles.indexOf(r.student)], data[2][styles.indexOf(r.instructor)]];
  return compileWeaponMotion(pair, weapon, options);
}
