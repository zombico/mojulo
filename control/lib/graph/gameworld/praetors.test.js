// THE EBON PRAETORS (praetors.js): each a duel the boss director plays (its named moves told and opened after, its
// phases quickening), held to the boss laws on the knight's own body (its run and its roll, no jump), stood in its
// arena's boss room by the level's tasks. One Praetor picked in code: the first in the order (the concept).
import { describe, it, expect } from 'vitest';
import { PRAETORS, PRAETOR_IDS, praetorBoss, praetorLaws, praetorEntry, praetorFigure, KNIGHT_BODY } from './praetors.js';
import { EBON_CAST, EBON_LEVELS, ebonLevelPlan, praetorOfLevel, praetorLook } from './ebon-levels.js';
import { readBoss } from '../boss/bosses.js';
import { bossRule } from '../boss/stand.js';
import { composeLive } from '../worlds/controllable/compose.js';
import { poleCard } from './feel/cards.js';
import { MEADOWMARK_HERO, readGameworld } from './index.js';
import { runSteps } from './runner.js';
import { gameStages } from './levels.js';
import { tasksCast, PRAETOR_SHIELD_TURN } from './tasks.js';

const id = PRAETOR_IDS.slice().sort((a, b) => PRAETORS[a].order - PRAETORS[b].order)[0];
const P = PRAETORS[id];

describe('a Praetor\'s duel', () => {
  it('is a boss the director reads: its moves the shelf\'s patterns in its own words, its phases falling and quickening', () => {
    const B = readBoss(praetorBoss(id));
    expect(Object.keys(B.moves).length).toBeGreaterThanOrEqual(3);
    for (const [m, x] of Object.entries(P.moves)) expect([m, B.moves[m].says]).toEqual([m, x.says]);
    expect(praetorLaws(id).filter((l) => !l.holds)).toEqual([]);
  });
  it('is measured on the knight\'s body: its run, its roll, no jump', () => {
    const K = poleCard('ebon-spirits');
    expect(KNIGHT_BODY.speed).toBe(K.ground.run);
    expect(KNIGHT_BODY.dive.dur).toBeCloseTo(K.dodge.frames / 60, 2);
    expect(KNIGHT_BODY.dive.iframes).toBeCloseTo((K.dodge.iframes[1] - K.dodge.iframes[0]) / 60, 2);
    expect(K.jump.none).toBe(true);
    expect(KNIGHT_BODY).not.toHaveProperty('jump');
  });
  it('stands in the level its row names, its boss room\'s fight; a plan with no Praetor yet keeps the dark knight', () => {
    expect(EBON_CAST[id]).toEqual(praetorEntry(id));
    const plan = ebonLevelPlan(P.arena), boss = Object.values(plan.fights).find((F) => F.kind === 'boss');
    expect(boss.waves).toEqual([{ [id]: 1 }]);
    expect(praetorOfLevel(P.arena)).toBe(id);
    const other = Object.keys(EBON_LEVELS).find((k) => !praetorOfLevel(k));
    if (other) expect(Object.values(ebonLevelPlan(other).fights).find((F) => F.kind === 'boss').waves).toEqual([{ boss: 1 }]);
  });
  it('on the runtime: it takes its named moves at its tempo, each laid with its tell, against the knight', () => {
    const CW = composeLive(), rule = bossRule(praetorBoss(id), { seed: 1, first: 1 });
    const w = CW.createWorld({ entities: [
      { id: 'p', pilotable: true, rule: { type: 'platform', speed: 4.2, collideRadius: 0.3, collideHeight: 1.7 }, body: { type: 'box', size: [0.6, 0.6, 1.8], hittable: true, hp: 100, radius: 0.35 }, transform: { pos: [0, 0, 0], heading: 0 } },
      { id: 'b', team: 'foes', rule: { type: 'platform', speed: 3, collideRadius: 0.4, collideHeight: 2.4, boss: rule, mind: { rank: 'boss', phases: [] } }, body: { type: 'box', size: [0.8, 0.8, 2.4], hittable: true, hp: 500, radius: 0.4 }, transform: { pos: [4, 0, 0], heading: Math.PI } },
    ] });
    const seen = new Set();
    for (let f = 0; f < 60 * 12; f++) { CW.stepWorld(w, {}, 1 / 60, { ground: () => 0 }); for (const h of w.bossHazards ?? []) if (h.move) seen.add(h.move); }
    expect(w.bosses?.b).toMatchObject({ name: P.name });
    expect(seen.size).toBeGreaterThan(0);
    for (const m of seen) expect(Object.keys(P.moves)).toContain(m);
  });
});

// ITS LOOK: its figure made by the hero door from its row's words (the person's drawing, read) by the run's foe step,
// and its duel stood on it

describe('a Praetor\'s look', () => {
  const plan = ebonLevelPlan(P.arena), H = MEADOWMARK_HERO.characters.hero;
  const W = Object.fromEntries(Object.entries({ ...MEADOWMARK_HERO, id: 'ebon-look', feel: 'ebon-spirits', arsenal: 'auto', foes: EBON_CAST, fights: plan.fights, levels: { lv: plan.level }, start: undefined, links: undefined,
    characters: { ...MEADOWMARK_HERO.characters, hero: { ...H, adornment: { items: [{ id: 'blade', slot: 'right', build: { item: 'sword' }, serves: ['strike'] }] } } } }).filter(([, v]) => v !== undefined));
  it('is made by the hero door from its row\'s words, its reactions on it', () => {
    const S = runSteps(W, { ref: 'gw' }).find((s) => s.key === `foes-${id}`);
    expect(S.order.mint).toMatchObject({ via: 'hero', kind: 'layered' });
    const { motion: _m, ...words } = S.order.spec;
    // (its row's words, baked in its arena's light: its cube the arena plan's, its finish's door words on the mint)
    const { motion: _lm, ...look } = praetorLook(id).spec;
    expect(words).toEqual(look);
    expect(words.geocube).toMatchObject(ebonLevelPlan(P.arena).level.building.geocube);
    const { geocube: _g, bake: _b, rim: _r, ...own } = words;
    const { motion: walkOf, ...fig } = praetorFigure(id);
    expect(own).toEqual(fig);
    expect(S.order.spec.motion).toMatchObject(walkOf);
    expect(words).toMatchObject(praetorLook(id).door);
    expect(S.order.spec.motion).toBeTruthy();
  });
  it('is worn by the Praetor in its duel, on the figure the run made', () => {
    const G = readGameworld(W), st = gameStages(G).find((s) => s.level === 'lv');
    const C = tasksCast(G, 'lv', st, { refs: { [id]: `gw-foes-${id}` } }), e = C.entities.find((x) => x.rule?.boss?.praetor === id);
    expect(C.figures[e.body.figure]).toMatchObject({ heroRef: `gw-foes-${id}` });
    expect(e.body.scale).toBe(P.tier);
    // (standing in its own stance and stalking on its own walk: its figure's clips, never the library's walk or jog)
    expect(C.figures[e.body.figure].moves).toEqual({ ...PRAETOR_MOVES });
    // (its weapon dragged where its row says so: the page's chain and ball)
    expect(C.figures[e.body.figure].drag).toEqual(P.drag ? { ...P.drag } : undefined);
    // (and it walks at its own walk's pace, its stride its walk's ground: its feet never slide)
    expect(e.rule).toMatchObject(praetorPace(id));
    // (its blows read off its body: no mark on the floor, the follow-through held; a cut that lands on it seen to land)
    expect(e.rule.boss).toMatchObject({ marks: 'none', recover: true, title: '', faces: expect.any(Number) });
    // (it keeps the knight before it: always knowing where he is, never standing off from its blade)
    expect(e.rule.mind).not.toHaveProperty('perception'); expect(e.rule.meleeGiveUp).toBe(0);
    // (its blows its weapon's: the arm on its rule, each move it does not throw nor carry taken from within it, and its
    // mind's plain blow struck at it)
    const arm = e.rule.boss.arm;
    expect(arm).toBe(P.arm ?? PRAETOR_ARM);
    for (const [mv, M] of Object.entries(e.rule.boss.moves)) if (M.pattern !== 'charge' && !M.carries && !(e.rule.boss.marked ?? []).includes(mv)) expect(M.reach).toBeLessThanOrEqual(arm);
    for (const l of e.rule.loadout ?? []) if (l.strike === 'melee') expect(l.strikeReach).toBeLessThanOrEqual(arm);
    expect(e.body.hitTint).toEqual(expect.any(String));
    // (a Praetor with a shield flashes its steel when it blocks, told from the hit; its thrown blows keep their marks)
    expect(e.body.blockTint ?? null).toEqual(P.shield ? expect.any(String) : null);
    const thrown = Object.keys(P.moves).filter((m) => ['rain', 'barrage', 'lock', 'strafe', 'grid', 'toss', 'venom', 'boulder', 'lances', 'volley'].includes(P.moves[m].pattern));
    expect(e.rule.boss.marked ?? []).toEqual(thrown);
  });
});

// ITS PACE (PRAETOR_STRIDE, praetorPace): the ground its walk covers a cycle, measured on its cast's body as the hero door
// walks it on its row's dials, and its speed that over its walk's seconds at its tier. One Praetor here (the slowest
// walk's, picked in code); praetors.deep.test.js measures them all
import { PRAETOR_STRIDE, PRAETOR_WALK, PRAETOR_ARM, praetorPace } from './praetors.js';
import { motionPlan, heroLocomotion } from '../polygonizer/hero-motion.js';
import { validateRig } from '../polygonizer/station-loft-rig.js';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';
const walkGround = (id) => {
  const F = praetorFigure(id), R = validateRig(expandLayeredManifest({ kind: 'layered', hero: heroRecord({ cast: F.cast.pole, build: F.cast.build }) }).recipe.rig);
  const sp = motionPlan({ walk: F.motion.walk }).walk;
  return heroLocomotion(sp.spec, R, { frames: 24, tilt: sp.tilt }).v(sp.seconds) * sp.seconds;
};
describe('a Praetor\'s pace', () => {
  it('is its own walk\'s: the ground a cycle covers as measured, over the walk\'s seconds, at its tier', () => {
    const id = PRAETOR_IDS.reduce((a, b) => ((PRAETORS[a].walk?.seconds ?? PRAETOR_WALK.seconds) >= (PRAETORS[b].walk?.seconds ?? PRAETOR_WALK.seconds) ? a : b));
    expect(walkGround(id)).toBeCloseTo(PRAETOR_STRIDE[id], 2);
    const P = PRAETORS[id], sec = P.walk?.seconds ?? PRAETOR_WALK.seconds, pace = praetorPace(id);
    expect(pace.stride).toBeCloseTo(PRAETOR_STRIDE[id] * P.tier, 3);
    expect(pace.speed).toBeCloseTo((PRAETOR_STRIDE[id] * P.tier) / sec, 3);
    // (a stalk, never a jog: slower than the knight's walk would be quick)
    expect(pace.speed).toBeLessThan(KNIGHT_BODY.speed);
  }, 120_000);
});

// ITS SHIELD (a row's `shield`: PRAETOR_SHIELD, raised by the boss director between its moves): a blow at its front blocked,
// two in a row break it open; in a move it is down and the blow lands; it turns slower than a Praetor without one
import { PRAETOR_SHIELD } from './praetors.js';
import { EBON_ARSENAL, lowerArsenal } from './combos.js';
import { feelRule } from './feel/lower.js';

describe('a Praetor\'s shield', () => {
  const shielded = PRAETOR_IDS.find((k) => PRAETORS[k].shield);
  const duel = ({ first }) => {
    const CW = composeLive(), W = lowerArsenal(EBON_ARSENAL), R = feelRule('ebon-spirits');
    const w = CW.createWorld({ entities: [
      { id: 'p', pilotable: true, rule: { ...R, type: 'platform', eye: 0, strike: 'melee', strikeReach: 1.6, strikeDamage: 2, weapons: W, moveset: W[0].moveset }, body: { type: 'box', size: [0.6, 0.6, 1.8], hittable: true, hp: 100, radius: 0.35 }, transform: { pos: [0, 0, 0], heading: 0 } },
      { id: 'b', team: 'foes', rule: { type: 'static', boss: { ...bossRule(praetorBoss(shielded), { seed: 1, first }), shield: true }, guard: { ...PRAETOR_SHIELD } }, body: { type: 'box', size: [0.6, 0.6, 1.8], hittable: true, hp: 500, radius: 0.35 }, transform: { pos: [1.3, 0, 0], heading: Math.PI } },
    ] });
    const step = (inp = {}, n = 1) => { for (let i = 0; i < n; i++) CW.stepWorld(w, inp, 1 / 60, { ground: () => 0 }); };
    step({}, 4);
    return { w, p: w.byId.p, b: w.byId.b, step, cut: () => { step({ fire: 1 }); step({}, 45); } };
  };
  it('blocks a blow at its front between its moves; two in a row break it open, and the third lands', () => {
    const D = duel({ first: 60 });
    expect(D.b.guarding).toBe(true);
    D.cut();
    expect(D.b.body.hp).toBe(500);
    expect(D.b.lastGuard).toMatchObject({ kind: 'block', by: 'p' });
    D.cut();
    expect(D.b.lastGuard.kind).toBe('break');
    expect(D.b.guarding).toBe(false);
    D.cut();
    expect(D.b.body.hp).toBeLessThan(500);
  });
  it('turns slower than a Praetor without one, so the knight can come round it', () => {
    expect(PRAETOR_SHIELD_TURN).toBeLessThan(2);
  });
  it('is down through a move: the blow lands', () => {
    const D = duel({ first: 0.1 });
    D.step({}, 20);
    expect(D.b.bossS.cur).toBeTruthy();
    expect(D.b.guarding).toBe(false);
    D.cut();
    expect(D.b.body.hp).toBeLessThan(500);
  });
});

// A PRAETOR THAT CALLS (a row's `summons`, its class a summoner's): its summons stood asleep with it in its duel, called by
// it once it is woken (worlds/controllable/summon.js), and put away with its fight at a death (the gauntlet's `kin`).
// The Praetor picked in code: the first that calls
import { layTasks } from './tasks.js';
describe('a Praetor that calls the dead', () => {
  const cid = PRAETOR_IDS.find((k) => PRAETORS[k].summons);
  it('its summons stand asleep with it, bound to it, and are its fight\'s kin', () => {
    if (!cid) return;
    expect(EBON_CAST[cid].summons).toEqual(PRAETORS[cid].summons);
    const plan = ebonLevelPlan(PRAETORS[cid].arena), H = MEADOWMARK_HERO.characters.hero;
    const W = Object.fromEntries(Object.entries({ ...MEADOWMARK_HERO, id: 'ebon-call', feel: 'ebon-spirits', arsenal: 'auto', foes: EBON_CAST, fights: plan.fights, levels: { lv: plan.level }, start: undefined, links: undefined,
      characters: { ...MEADOWMARK_HERO.characters, hero: { ...H, adornment: { items: [{ id: 'blade', slot: 'right', build: { item: 'sword' }, serves: ['strike'] }] } } } }).filter(([, v]) => v !== undefined));
    const G = readGameworld(W), st = gameStages(G).find((s) => s.level === 'lv');
    const C = tasksCast(G, 'lv', st, {}), m = C.entities.find((x) => x.rule?.boss?.praetor === cid);
    expect(m.rule.summon.ids).toHaveLength(PRAETORS[cid].summons.count);
    const kin = C.entities.filter((x) => x.rule?.summoned?.by === m.id);
    expect(kin.map((x) => x.id)).toEqual(m.rule.summon.ids);
    expect(kin.every((x) => x.dormant && x.rule.summoned.bound)).toBe(true);
    const L = layTasks(G, 'lv', st);
    expect(L.mechanic.arenas.at(-1).kin).toEqual(m.rule.summon.ids);
    expect(L.mechanic.arenas.slice(0, -1).some((A) => A.kin)).toBe(false);
  });
});

// ITS HANDS SIZED TO ITS ARMS (praetors.js handsOf): the hand grows with the forearm a tune thickened, more under a
// vambrace, never below the cast's own. Picked in code: the Praetor with the thickest forearm and the one with the thinnest
import { handsOf, PRAETOR_HANDS } from './praetors.js';
describe('a Praetor\'s hands', () => {
  const by = PRAETOR_IDS.slice().sort((a, b) => (PRAETORS[a].figure.tune?.forearm ?? 1) - (PRAETORS[b].figure.tune?.forearm ?? 1));
  it('grow with the arm they hang from, the vambrace over it counted, within the tune\'s limit', () => {
    const thick = PRAETORS[by.at(-1)].figure, h = praetorFigure(by.at(-1)).tune.hands;
    expect(h).toBeGreaterThan(1);
    expect(h).toBeLessThanOrEqual(PRAETOR_HANDS.max);
    expect(h).toBeGreaterThanOrEqual(Math.min(PRAETOR_HANDS.max, thick.tune.forearm));
    expect(handsOf({ tune: { forearm: 1.2 }, adorn: { type: 'armor' } })).toBeCloseTo(1.2 * PRAETOR_HANDS.vambrace, 2);
    expect(handsOf({ tune: { forearm: 1.2 }, adorn: { type: 'armor', without: ['vambrace'] } })).toBe(1.2);
    expect(handsOf({ tune: { forearm: 1.2, hands: 1.05 } })).toBe(1.05);
  });
  it('a thin arm keeps the cast\'s own hand, its words untouched', () => {
    const thin = by[0];
    expect(handsOf(PRAETORS[thin].figure)).toBe(1);
    const { clips: _c, motion: _m, ...words } = praetorFigure(thin);
    expect(words).toEqual(JSON.parse(JSON.stringify(PRAETORS[thin].figure)));
  });
});

import { praetorClips, weaponHand, legsOf, PRAETOR_STANCE, PRAETOR_MOVES } from './praetors.js';
import { validateHeroMotion } from '../polygonizer/hero-motion.js';
import { ATTACK_POSES, mirrorPose } from '../boss/looks.js';
import { validateHeroClips } from '../polygonizer/hero-gesture.js';
describe('a Praetor\'s wind-ups, blows and stance', () => {
  // (one with a stance and its own poses, one on the shelf's, and the shelf's turned for a left hand)
  const own = PRAETOR_IDS.find((id) => PRAETORS[id].stance && PRAETORS[id].poses), shelf = PRAETOR_IDS.find((id) => !PRAETORS[id].poses && Object.values(PRAETORS[id].moves).some((m) => ATTACK_POSES[m.pattern]));
  it('each move\'s pattern wound up and struck, its door\'s words, on its figure', () => {
    for (const id of [own, shelf]) {
      const C = praetorClips(id), pats = Object.values(PRAETORS[id].moves).map((m) => m.pattern);
      expect(validateHeroClips(C)).toEqual([]);
      for (const p of pats) if (ATTACK_POSES[p] || PRAETORS[id].poses?.[p]) { expect(C[`wind_${p}`]).toHaveLength(2); expect(C[`strike_${p}`][0]).toEqual(C[`wind_${p}`][1]); }
      expect(praetorFigure(id).clips).toEqual(C);
      // (and its BLOW, the plain one its mind throws between its moves: from its stance through a strike's wind-up and
      // blow and back, what every swing state plays)
      const bp = pats.includes('cleave') && C.strike_cleave ? 'cleave' : pats.find((q) => C[`strike_${q}`]);
      expect(C.blow).toEqual([C.stance[0], ...C[`strike_${bp}`], C.stance[0]].map((k) => ({ ...k, ...legsOf(C.stance[0]) })));
      for (const st of ['swing_neutral', 'swing_forward', 'swing_back', 'swing_left', 'swing_right']) expect(PRAETOR_MOVES[st]).toBe('blow');
    }
  });
  it('its own poses over the shelf\'s, wound up from its stance, and the stance its own clip', () => {
    const P = PRAETORS[own], C = praetorClips(own), p = Object.keys(P.poses)[0];
    expect(C[`wind_${p}`]).toEqual([JSON.parse(JSON.stringify(P.stance[0])), { ...JSON.parse(JSON.stringify(P.poses[p].wound)), ...legsOf(P.stance[0]) }]);
    expect(C.stance).toEqual(JSON.parse(JSON.stringify(P.stance)));
  });
  it('stands and strikes on planted feet apart, never together; a row with no stance stands in the shelf\'s guard, turned to its hand', () => {
    for (const id of [own, shelf]) {
      const C = praetorClips(id), legs = legsOf(C.stance[0]);
      expect(legs.support).toBe('both');
      expect(legs.stance).toBeGreaterThanOrEqual(1.8);
      for (const [n, keys] of Object.entries(C)) if (n !== 'stance') for (const k of keys) expect(legsOf(k)).toEqual(legs);
    }
    const plain = PRAETOR_IDS.find((id) => !PRAETORS[id].stance);
    const left = weaponHand(PRAETORS[plain].figure) === 'left';
    expect(praetorClips(plain).stance[0].stagger).toBe((left ? -1 : 1) * PRAETOR_STANCE[0].stagger);
  });
  it('stalks on its own walk: the door\'s walk dials, its row\'s over the Praetors\'', () => {
    for (const id of PRAETOR_IDS.filter((x, i) => i === 0 || !PRAETORS[x].walk).slice(0, 2)) {
      const M = praetorFigure(id).motion;
      expect(validateHeroMotion(M)).toEqual([]);
      expect(M.walk).toEqual({ ...PRAETOR_WALK, ...(PRAETORS[id].walk ?? {}) });
    }
  });
  it('a left hand does the shelf\'s blow on its own side', () => {
    const W = ATTACK_POSES.cleave.wound, M = mirrorPose(W);
    expect(M.armL).toEqual({ ...W.armR, x: -W.armR.x });
    expect(M.elbowL).toBe(W.elbowR);
    expect(M.spine.twist[0]).toBe(W.spine.twist[0] === 'right' ? 'left' : 'right');
    expect(mirrorPose(M)).toEqual(W);
    expect(weaponHand({ gear: { left: {} } })).toBe('left');
    expect(weaponHand({ gear: { right: {}, left: {} } })).toBe('right');
  });
});


import { stampHero, withDefaultForm, withDefaultWalk } from '../polygonizer/motion-stamp.js';
import { compileLayered } from '../polygonizer/station-loft.js';
import { poseLayered } from '../polygonizer/hero-gesture.js';

describe('card armour on the minted figure', () => {
  it.each([
    ['svothrir', 'ribSweep', 4],
    ['caillus', 'mantle', 2],
    ['volgoth', 'lame', 8],
  ])('%s wears its chest strokes and fitted knee caps through the guard', (name, stroke, count) => {
    const hero = heroRecord(stampHero(withDefaultWalk(withDefaultForm(praetorLook(name).spec))));
    const { recipe, dials } = expandLayeredManifest({ kind: 'layered', hero });
    const base = compileLayered(recipe, dials);
    const { mesh } = poseLayered(base, recipe, recipe.clips.stance[0]);
    const indices = (prefix) => mesh.pointIds.flatMap((key, i) => key.startsWith(prefix) ? [i] : []);
    const strokes = indices('adorn.torso-' + stroke);
    expect(new Set(strokes.map((i) => mesh.pointIds[i].split('.')[1].split('/')[0])).size).toBe(count);
    expect(mesh.vertices.every((p) => p.every(Number.isFinite))).toBe(true);
    for (const leg of ['R', 'L']) {
      const cap = indices('adorn.kneeBridge' + leg + '-cop');
      const knee = indices('kneeBridge' + leg + '/');
      expect(cap.length).toBeGreaterThan(0);
      expect(knee.length).toBeGreaterThan(0);
      const span = (vertices, axis) => {
        const v = vertices.map((i) => mesh.vertices[i][axis]);
        return Math.max(...v) - Math.min(...v);
      };
      for (const axis of [0, 1, 2]) expect(span(cap, axis)).toBeLessThan(span(knee, axis) + 0.12);
    }
  }, 30000);
});