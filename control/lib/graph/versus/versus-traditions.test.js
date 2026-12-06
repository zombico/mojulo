// The ways a body has been taught to strike: a tradition is a fighter's guard (where its moves start and come home,
// what its idle boxes are), its rhythm, its stance and its moves in every slot; a strike carries weight (it
// accelerates into contact and is carried on past it); a spinning move completes its turn at contact; and a fighter
// without a tradition is the genre's own, nothing added. The cases are picked in code, one per procedure; the
// sweep over every family is versus-traditions.deep.test.js.
import { describe, it, expect } from 'vitest';
import { TRADITIONS, FAMILIES, traditionRests } from './versus-traditions.js';
import { POSES, SPECIALS } from './versus-library.js';
import { ARCHETYPES } from './versus-solver.js';
import { compileFighter, compileNormal, strikeBody, switchKick } from './versus-compile.js';
import { PLANT } from './versus-balance.js';
import { solveFighter } from './versus-solver.js';
import { fighterSpec } from './versus-sheet.js';
import { rigJoints, seenJoints, lerpPose } from './versus-rig.js';
import { reactionPose } from './versus-react.js';
import { figureBase, figurePose } from './versus-figure.js';

const fighter = (intent) => compileFighter(solveFighter({ id: 'x', ...intent }).recipe);
const WORDS = Object.keys(TRADITIONS);
// a tradition that throws no kicks, and one whose guard is lower than the genre's
const PUNCHER = WORDS.find((t) => Object.values(TRADITIONS[t].normals).every((f) => !/^(toe|ankle|knee)/.test(FAMILIES[f].limb)));
const LOW = WORDS.find((t) => (TRADITIONS[t].guard.hip ?? [0, 0])[1] < -40);
const pelvisY = (pose, F) => rigJoints(F.body, pose).pelvis[1];

describe('versus: a tradition is how a fighter stands and strikes', () => {
  it('fills every slot from its own moves, says so, and stands its own way', () => {
    const t = WORDS[0], { recipe, notes } = solveFighter({ id: 'x', tradition: t });
    expect(Object.fromEntries(Object.entries(recipe.normals).map(([k, v]) => [k, v.family]))).toMatchObject(
      Object.fromEntries(Object.entries(TRADITIONS[t].normals).filter(([k]) => k !== 'stand.H')));
    expect(notes).toContain(TRADITIONS[t].says);
    expect(recipe.tradition).toBe(t);
    const square = WORDS.find((w) => TRADITIONS[w].stance.open < 0);
    expect(solveFighter({ id: 'x', tradition: square }).recipe.stance.open).toBeLessThan(solveFighter({ id: 'x' }).recipe.stance.open);
    expect(() => solveFighter({ id: 'x', tradition: 'fencing' })).toThrow(/tradition 'fencing' is one of boxing/);
  });

  it('its guard is where every move starts and comes home, and what its idle boxes are', () => {
    const F = fighter({ tradition: LOW }), G = fighter({});
    const jab = F.moves['stand.L'];
    expect(jab.frames[jab.total].pose).toEqual(expect.objectContaining({ torso: TRADITIONS[LOW].guard.torso }));
    expect(F.poses.guard).toBe(TRADITIONS[LOW].guard);
    // a lower guard stands lower: its idle boxes come down with it
    expect(F.idle.stand.hurt[0][3]).toBeLessThan(G.idle.stand.hurt[0][3]);
    expect(pelvisY(F.poses.guard, F)).toBeLessThan(pelvisY(POSES.guard, F));
  });

  it('a high guard (a peekaboo) holds both fists at the head, higher than the genre guard holds them, the rear one kept there through its jab', () => {
    const high = WORDS.find((t) => TRADITIONS[t].guard.armB && TRADITIONS[t].guard.armB[1] >= 170);
    const F = fighter({ tradition: high }), at = (pose) => rigJoints(F.body, pose);
    const G = at(F.poses.guard), genre = at(POSES.guard);
    for (const k of ['fistF', 'fistB']) {
      expect(G[k][1]).toBeGreaterThan(Math.max(G.shoulder[1], genre[k][1]));
      expect(G[k][1]).toBeLessThan(G.head[1] + 80);
    }
    const jab = F.moves['stand.L'], J = at(jab.frames[jab.startup].pose);
    expect(J.fistB[1]).toBeGreaterThan(J.shoulder[1]);
  });

  it('a tradition that throws no kicks throws no kicking special: the same role and motion thrown with the hands', () => {
    const KICKED = /^(toe|ankle|knee)/;
    const handed = (id) => Object.values(SPECIALS).some((sp) => sp.rps === SPECIALS[id].rps && sp.motion === SPECIALS[id].motion && !KICKED.test(sp.limb));
    const [arch, a] = Object.entries(ARCHETYPES).find(([, x]) => Object.values(x.specials).some((id) => KICKED.test(SPECIALS[id].limb) && handed(id)));
    const [at, kick] = Object.entries(a.specials).find(([, id]) => KICKED.test(SPECIALS[id].limb) && handed(id));
    const { recipe, notes } = solveFighter({ id: 'x', archetype: arch, tradition: PUNCHER });
    const to = recipe.specials[at].id;
    expect(KICKED.test(SPECIALS[to].limb)).toBe(false);
    expect(SPECIALS[to]).toMatchObject({ rps: SPECIALS[kick].rps, motion: SPECIALS[kick].motion });
    expect(notes.join(' ')).toMatch(new RegExp(`${PUNCHER} throws no kicks: ${at} ${kick}`));
    // (the genre's own fighter, and a tradition that kicks, keep the kick)
    expect(solveFighter({ id: 'x', archetype: arch }).recipe.specials[at].id).toBe(kick);
    const kicker = WORDS.find((t) => Object.values(TRADITIONS[t].normals).some((f) => KICKED.test(FAMILIES[f].limb)));
    expect(solveFighter({ id: 'x', archetype: arch, tradition: kicker }).recipe.specials[at].id).toBe(kick);
  });

  it('a strike that glides steps in along the floor: the stepping foot moves forward and never leaves it', () => {
    const [t, slot] = WORDS.flatMap((w) => Object.entries(TRADITIONS[w].normals).map(([k, f]) => [w, k, f])).find(([, , f]) => FAMILIES[f].glide);
    const F = fighter({ tradition: t }), m = F.moves[slot], J = (f) => rigJoints(F.body, m.frames[f].pose);
    const [restX, restY] = rigJoints(F.body, F.poses.guard).toeF, toes = m.frames.slice(1).map((_, i) => J(i + 1).toeF);
    expect(Math.max(...toes.map((p) => p[0]))).toBeGreaterThan(restX + 20);
    // (its sole as low as it stood, every frame: a lifted step, however low, rises off it)
    for (const p of toes) expect(Math.abs(p[1] - restY)).toBeLessThan(2);
  });

  it('a fighter without a tradition is the genre\'s own: nothing added to what it compiles to', () => {
    const G = fighter({});
    for (const k of ['tradition', 'poses', 'rhythm']) expect(G).not.toHaveProperty(k);
    expect(traditionRests(undefined)).toBeNull();
  });

  it('a signature swaps among the tradition\'s own moves, and says when it throws none to swap', () => {
    const kicker = WORDS.find((t) => t !== PUNCHER && Object.values(TRADITIONS[t].normals).some((f) => /^fist/.test(FAMILIES[f].limb) && FAMILIES[f].stance === 'stand'));
    const { recipe } = solveFighter({ id: 'x', tradition: kicker, signature: ['kicks'] });
    const own = new Set([...Object.values(TRADITIONS[kicker].normals), ...TRADITIONS[kicker].families]);
    for (const { family } of Object.values(recipe.normals)) expect(own.has(family) || family === 'uppercut', family).toBe(true);
    expect(solveFighter({ id: 'x', tradition: PUNCHER, signature: ['kicks'] }).notes.join(' ')).toMatch(new RegExp(`${PUNCHER} throws no kicks`));
  });

  it('a roster entry says it as a word, or as tradition; one it does not know is refused by name', () => {
    expect(fighterSpec(WORDS[1], 0)).toMatchObject({ roll: { facets: {} }, over: { tradition: WORDS[1] } });
    expect(fighterSpec({ archetype: 'hero', tradition: WORDS[2] }).over).toEqual({ tradition: WORDS[2] });
    expect(() => fighterSpec({ tradition: 'fencing' })).toThrow(/tradition is how the fighter strikes: boxing/);
  });
});

describe('versus: a strike carries weight', () => {
  const withFollow = Object.entries(FAMILIES).find(([, f]) => f.stance === 'stand' && f.follow && !f.strike.spin)[0];
  it('accelerates into contact: from the load, each step of the strike turns the joints further than the last', () => {
    const F = compileFighter({ ...solveFighter({ id: 'x' }).recipe, normals: { ...solveFighter({ id: 'x' }).recipe.normals, 'stand.H': { family: withFollow } } });
    const m = F.moves['stand.H'], P = (f) => m.frames[f].pose;
    const angles = (p) => [p.torso, ...p.armF, ...p.armB, ...p.legF, ...p.legB];
    const step = (f) => angles(P(f)).reduce((sum, a, i) => sum + Math.abs(a - angles(P(f - 1))[i]), 0);
    const load = Math.max(1, Math.round((m.startup - 1) * 0.6));
    const steps = []; for (let f = load + 1; f <= m.startup; f++) steps.push(step(f));
    steps.slice(1).forEach((d, i) => expect(d).toBeGreaterThan(steps[i]));
  });

  it('is carried on past contact to its follow, then comes home by the end of recovery', () => {
    const fam = FAMILIES[withFollow];
    const F = compileFighter({ ...solveFighter({ id: 'x' }).recipe, normals: { ...solveFighter({ id: 'x' }).recipe.normals, 'stand.H': { family: withFollow } } });
    const m = F.moves['stand.H'], lastActive = m.startup + m.active - 1;
    // (the trunk and the arms as the family keys them: the legs stand where the feet are planted, versus-balance.js)
    const near = (a, b) => Math.abs((a.torso ?? 0) - (b.torso ?? 0)) + Math.abs(a.armB[0] - b.armB[0]) + Math.abs(a.armF[0] - b.armF[0]);
    const passes = m.frames.slice(lastActive + 1).some((fr) => near(fr.pose, fam.follow) < 1);
    expect(passes).toBe(true);
    expect(near(m.frames[m.total].pose, POSES.guard)).toBeLessThan(1);
  });

  it('a spinning move turns its back in the load and completes the turn at contact, so the hit lands square', () => {
    const [id, fam] = Object.entries(FAMILIES).find(([, f]) => (f.strike.spin ?? 0) >= 360);
    const t = Object.keys(TRADITIONS).find((w) => Object.values(TRADITIONS[w].normals).includes(id));
    const F = compileFighter({ ...solveFighter({ id: 'x', tradition: t }).recipe });
    const slot = Object.entries(TRADITIONS[t].normals).find(([, f]) => f === id)[0];
    const m = F.moves[slot];
    expect(m.id).toBe(id);
    for (let f = m.startup; f < m.startup + m.active; f++) expect(m.frames[f].pose.spin % 360).toBe(0);
    expect(Math.max(...m.frames.slice(1, m.startup).map((fr) => fr.pose.spin ?? 0))).toBeGreaterThanOrEqual(180);
    // and it comes home having turned whole: the last frame faces as it began
    expect(m.frames[m.total].pose.spin % 360).toBe(0);
  });

  it('a hook swings the hand across to the centre line in the round; the side view sees only its line', () => {
    const [, hook] = Object.entries(FAMILIES).find(([, f]) => f.limb === 'fistF' && f.strike.hands && f.strike.hands[0] <= 0);
    const F = fighter({}), base = figureBase(F.body), J = rigJoints(F.body, hook.strike);
    const across = figurePose(base, J, { face: 1, hands: hook.strike.hands }), plain = figurePose(base, J, { face: 1 });
    // (bladed, the lead shoulder is already near the centre line: the hook ends on it)
    expect(across.wristL[0]).toBeCloseTo(0, 6);
    expect(Math.abs(plain.wristL[0])).toBeGreaterThan(0.02);
    // (the arm bent as the stick's either way, pointing as the stick's: across, its reach goes into the depth)
    const fold = (N) => { const u = N.shoulderL.map((v, i) => v - N.elbowL[i]), w = N.wristL.map((v, i) => v - N.elbowL[i]); return Math.acos((u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / Math.hypot(...u) / Math.hypot(...w)); };
    const line = (N) => Math.atan2(N.wristL[2] - N.shoulderL[2], N.wristL[1] - N.shoulderL[1]);
    expect(fold(across)).toBeCloseTo(fold(plain), 6);
    expect(line(across)).toBeCloseTo(line(plain), 6);
    expect(lerpPose(hook.strike, POSES.guard, 0.5).hands[0]).toBeCloseTo((hook.strike.hands[0] + 0.75) / 2, 6);
  });
});

describe('versus: the runtime stands a tradition\'s body', () => {
  it('a hit comes home to the fighter\'s own guard', () => {
    const own = traditionRests(LOW);
    const p = { st: 'hit', sf: 20, stun: 0, low: 0, y: 0, ko: 0, rx: { k: 'hit', h: 1, w: 1 } };
    expect(reactionPose(p, {}, { guard: own.stand, crouch: own.crouch }).torso).toBe(own.stand.torso);
    expect(reactionPose(p, {}).torso).toBe(POSES.guard.torso);
  });
});

describe('versus: every strike moves as a body', () => {
  const kicks = Object.entries(FAMILIES).filter(([, f]) => f.stance === 'stand' && /^(toe|ankle)/.test(f.limb) && !f.strike.spin);
  const highKick = (side, flag) => kicks.find(([, f]) => f.limb.endsWith(side) && f.strike[`leg${side}`][0] >= 80 && !!f[flag] === false && !f.through && !f.straight);
  const knee = (leg) => leg[0] - leg[1];   // how far the knee is bent (degrees between the thigh and the shin)

  it('a kick\'s knee leads: it chambers at least to the strike\'s height with the shin folded, re-chambers after, and lands folded', () => {
    const [, fam] = highKick('F');
    const b = strikeBody(fam);
    expect(b.load.legF[0]).toBeGreaterThanOrEqual(Math.min(fam.strike.legF[0] + 8, 125) - 1e-9);
    expect(knee(b.load.legF)).toBeGreaterThanOrEqual(115);
    expect(knee(b.follow.legF)).toBeGreaterThanOrEqual(110);
    expect(knee(b.land.legF)).toBeGreaterThanOrEqual(100);
    expect(b.land.legF[0]).toBeLessThan(b.follow.legF[0]);
    // one that swings through the target, or rises straight, does neither
    const [, through] = kicks.find(([, f]) => f.through);
    const leg = (f) => `leg${f.limb.slice(-1)}`;
    // (swung through, the leg keeps its line past the target, not pulled back up, and folds to come home)
    expect(strikeBody(through).follow[leg(through)][0]).toBe(through.follow[leg(through)][0]);
    expect(knee(strikeBody(through).follow[leg(through)])).toBeGreaterThanOrEqual(110);
    const [, straight] = kicks.find(([, f]) => f.straight);
    expect(strikeBody(straight).load[`leg${straight.limb.slice(-1)}`]).toEqual(straight.load[`leg${straight.limb.slice(-1)}`]);
  });

  it('the weight comes over the standing leg, its knee giving, and the trunk leans away from a high kick', () => {
    const F = fighter({}), [, fam] = highKick('F'), b = strikeBody(fam);
    expect(knee(b.strike.legB)).toBeGreaterThanOrEqual(16 - 1e-9);
    expect(b.strike.torso).toBeLessThan(0);
    // one that leaves the standing leg to its guard stands it under the hips
    const free = { ...fam, strike: { ...fam.strike, legB: POSES.guard.legB } };
    const J = rigJoints(F.body, strikeBody(free).strike), G = rigJoints(F.body, POSES.guard);
    expect(Math.abs(J.ankleB[0] - J.pelvis[0])).toBeLessThan(Math.abs(G.ankleB[0] - G.pelvis[0]));
  });

  it('a thrust kick stands in a line: the head, the hips and the heel, the trunk leaning away from the leg', () => {
    // (one kick a procedure: one thrown facing them, one with the back turned)
    const F = fighter({}), deg = (v) => Math.atan2(v[0], v[1]) * 180 / Math.PI;
    for (const turned of [false, true]) {
      const [id, fam] = Object.entries(FAMILIES).find(([, f]) => f.line && f.stance === 'stand' && !!f.strike.spin === turned);
      const t = Object.keys(TRADITIONS).find((w) => TRADITIONS[w].moves[id]);
      const m = compileNormal(F.body, 'stand.H', { family: id }, null, t ? traditionRests(t) : undefined);
      const J = rigJoints(F.body, m.frames[m.startup].pose), end = J[fam.limb];
      const trunk = deg([J.neck[0] - J.pelvis[0], J.neck[1] - J.pelvis[1]]), leg = deg([end[0] - J.pelvis[0], end[1] - J.pelvis[1]]);
      expect(Math.abs(((trunk - leg) + 540) % 360 - 180), id).toBeGreaterThanOrEqual(155);
      // (the trunk leans away from the leg, which the side sees on the far side of the hips from the head)
      expect(Math.sign(J.neck[0] - J.pelvis[0]), id).toBe(-Math.sign(end[0] - J.pelvis[0]));
    }
  });

  it('a kick with its back turned lands at the turn (180): the side sees its heel go at the foe, the foot it turns on kept where it stood', () => {
    const F = fighter({});
    const [id, fam] = Object.entries(FAMILIES).find(([, f]) => f.stance === 'stand' && Math.abs(Math.cos((f.strike.spin ?? 0) * Math.PI / 180) + 1) < 1e-9);
    const m = compileNormal(F.body, 'stand.H', { family: id }), S = fam.limb.slice(-1), U = S === 'F' ? 'B' : 'F';
    const seen = (f) => seenJoints(rigJoints(F.body, m.frames[f].pose), m.frames[f].pose.spin);
    // its own frame keys the heel out behind it; seen turned, it is out in front, and so is the hit
    const own = rigJoints(F.body, m.frames[m.startup].pose), J = seen(m.startup);
    expect(own[fam.limb][0]).toBeLessThan(own.pelvis[0]);
    expect(J[fam.limb][0] - J.pelvis[0]).toBeGreaterThan(F.body.thigh);
    expect(m.frames[m.startup].hit[2]).toBeGreaterThan(J.pelvis[0] + F.body.thigh);
    expect(m.reach).toBeGreaterThan(F.body.height * 0.5);
    // the standing foot, as the side sees it, stays near where it stood through the turn and the kick
    const R = rigJoints(F.body, POSES.guard);
    for (let f = 1; f < m.startup + m.active; f++) expect(Math.abs(seen(f)[`ankle${U}`][0] - R[`ankle${U}`][0]), `f${f}`).toBeLessThan(F.body.foot * 0.25);
    // and an unturned body is seen as it is
    expect(seenJoints(own, 0)).toBe(own);
    expect(seenJoints(own, 360)).toBe(own);
  });

  it('a rear-leg kick is thrown as a switch kick: the far leg kicks, the rear foot stepping up behind the front first, a foot always down', () => {
    const F = fighter({}), sole = (J, s) => Math.min(J[`ankle${s}`][1], J[`toe${s}`][1]);
    const [id, fam] = Object.entries(FAMILIES).find(([, f]) => switchKick(f) && !f.through && !f.straight);
    const m = compileNormal(F.body, 'stand.H', { family: id }), R = rigJoints(F.body, POSES.guard);
    // (the side view's front leg is the round body's far one, versus-figure.js: the front of the body is seen behind it)
    expect(m.switch).toBe(true);
    expect(m.limb).toBe(fam.limb.replace(/B$/, 'F'));
    const J = (f) => rigJoints(F.body, m.frames[f].pose);
    for (let f = 1; f <= m.total; f++) expect(Math.min(sole(J(f), 'F'), sole(J(f), 'B')), `f${f}`).toBeLessThanOrEqual(PLANT.down);
    // the front foot holds where it stood until the rear foot is down, stepped up behind it
    const up = m.frames[m.startup].pose, B = rigJoints(F.body, up).toeB[0];
    expect(B).toBeGreaterThan(R.toeB[0] + 50);
    expect(B).toBeLessThanOrEqual(R.toeF[0]);
    const landed = [...Array(m.startup).keys()].slice(1).find((f) => Math.abs(J(f).toeB[0] - B) < 1 && sole(J(f), 'B') <= PLANT.down);
    expect(landed).toBeLessThan(m.startup);
    // standing on it, the hips are where they stood: the kick lands where the near leg's would, not a step ahead
    expect(Math.abs((up.hip?.[0] ?? 0) - (POSES.guard.hip?.[0] ?? 0))).toBeLessThan(20);
    for (let f = 1; f <= landed; f++) { expect(Math.abs(J(f).toeF[0] - R.toeF[0]), `f${f}`).toBeLessThan(1); expect(sole(J(f), 'F')).toBeLessThanOrEqual(PLANT.down); }
    // and it comes home to its own guard, the rear foot behind
    for (const s of ['F', 'B']) expect(Math.abs(J(m.total)[`toe${s}`][0] - R[`toe${s}`][0]), s).toBeLessThan(1);
    // and the step costs no frames: the kick's frame data is the near leg's (a limbs scheme's button kicks with the leg
    // it names), so a game balanced on its kicks stays balanced
    const near = compileNormal(F.body, 'stand.4', { family: id, strength: 'H' });
    expect(near.switch).toBeUndefined();
    expect([m.startup, m.active, m.recovery]).toEqual([near.startup, near.active, near.recovery]);
    // a spinning kick turns its back instead, and a lead-leg kick is the far leg already
    expect(switchKick(Object.values(FAMILIES).find((f) => f.stance === 'stand' && (f.strike.spin ?? 0) >= 90 && /B$/.test(f.limb)))).toBeNull();
    expect(switchKick(Object.values(FAMILIES).find((f) => f.stance === 'stand' && /^(toe|ankle)F$/.test(f.limb)))).toBeNull();
  });

  it('the hips turn into a kick: a lead leg opens the far hip forward, a rear leg turns them over', () => {
    const lead = kicks.find(([, f]) => f.limb.endsWith('F') && f.strike.legF[0] >= 80 && f.strike.sway === undefined);
    const rear = kicks.find(([, f]) => f.limb.endsWith('B') && f.strike.legB[0] >= 80);
    if (lead) expect(strikeBody(lead[1]).strike.sway).toBeGreaterThan(0);
    expect(strikeBody(rear[1]).strike.sway).toBeLessThan(0);
  });

  it('a punch is driven by the body: coiled back in the load, the hips forward and down at the strike', () => {
    const [, fam] = Object.entries(FAMILIES).find(([, f]) => f.stance === 'stand' && f.limb === 'fistB');
    const b = strikeBody(fam), hip = (p) => p.hip ?? [0, 0];
    expect(hip(b.load)[0]).toBeLessThan(hip(fam.load)[0]);
    expect(hip(b.strike)[0]).toBeGreaterThan(hip(fam.strike)[0]);
    expect(hip(b.strike)[1]).toBeLessThan(hip(fam.strike)[1]);
    expect(b.strike.legB[2]).toBeLessThanOrEqual(64);   // the back heel up
  });

  it('a standing strike with neither a hand nor a leg (a headbutt) is left as it is written', () => {
    const [, other] = Object.entries(FAMILIES).find(([, f]) => f.stance === 'stand' && !/^(toe|ankle|knee|fist|elbow)/.test(f.limb));
    expect(strikeBody(other)).toBe(other);
  });
});
