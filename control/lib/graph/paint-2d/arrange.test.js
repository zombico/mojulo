import { describe, it, expect } from 'vitest';
import { newScene } from './form.js';
import { standSolid } from './solid.js';
import { arrange, readArrangement } from './arrange.js';
import { HANDS, readHand } from './hand.js';

const view = { w: 240, h: 160, horizon: 80, eye: 1.6 };
const box = (id, size) => [{ id, op: 'add', shape: { kind: 'box', center: [0, 0, size[2] / 2], size } }];
const set = (hut = [-3, 12], post = [1.5, 8], tower = [2, 30]) => [
  { name: 'tower', chief: true, terms: box('tower', [3, 3, 9]), at: tower },
  { name: 'hut', terms: box('hut', [2, 2, 2]), at: hut },
  { name: 'post', terms: box('post', [.4, .4, 1.5]), at: post },
];
const rect = (reads, name) => reads.rects.find(r => r.name === name);
// Where a thing really is on a traced plate.
function traced(plan, name) {
  const s = newScene({ ...plan.view, scale: 1 });
  s.ground({ albedo: '#a08060' });
  let thing;
  for (const { chief, terms, ...how } of plan.placings) { const t = standSolid(s, terms, how); if (how.name === name) thing = t; }
  let x0 = Infinity, x1 = -1, y0 = Infinity, y1 = -1;
  for (let j = 0; j < thing.mh; j++) for (let i = 0; i < thing.mw; i++) if (thing.mask[j * thing.mw + i]) { x0 = Math.min(x0, thing.x0 + i); x1 = Math.max(x1, thing.x0 + i + 1); y0 = Math.min(y0, thing.y0 + j); y1 = Math.max(y1, thing.y0 + j + 1); }
  return { x0, x1, y0, y1 };
}
// A face seen edge-on is a sample or two narrower on a plate this small than its true reach.
const agrees = (a, b, within = 3.5) => ['x0', 'x1', 'y0', 'y1'].every(k => Math.abs(a[k] - b[k]) <= within);

describe('an arrangement settles the picture before it is traced', () => {
  it('says nothing and changes nothing', () => {
    const s = set(), plan = arrange(view, s), points = [[10, 20], [30, 40]];
    expect(plan.placings).toBe(s);
    expect(plan.view).toEqual({ ...view, focal: 240 });
    expect(plan.card(points, 900)).toBe(points);
    expect([plan.row(80, 900), plan.lens, plan.back, plan.moved.length]).toEqual([80, 1, 0, 0]);
    expect(plan.reads).toEqual(plan.built);
    expect(plan.built.covered).toBe(0);
    expect(readArrangement({})).toBe(null);
    expect(readArrangement({ clear: .02 })).toBe(null);
    expect(readHand('plain').arrange).toBe(null);
    expect(() => readArrangement({ nearer: 2 })).toThrow(/arrangement is a row/);
    expect(() => readArrangement({ seat: 1.4 })).toThrow(/shares of the sheet/);
    // What it measures is what the plate will hold: the boxes are read off the solids' own surfaces.
    expect(agrees(rect(plan.built, 'tower'), traced(plan, 'tower'))).toBe(true);
    expect(agrees(rect(plan.built, 'hut'), traced(plan, 'hut'))).toBe(true);
  });

  it('moves the standpoint and nothing in the world', () => {
    const s = set(), plan = arrange(view, s, { high: 2, press: 2, fill: .6, horizon: .5 });
    expect(plan.view.eye).toBeCloseTo(3.2, 9);
    expect(plan.back).toBeCloseTo(30, 9);
    expect(plan.moved).toEqual([]);
    plan.placings.forEach((p, i) => { expect(p.at[0]).toBe(s[i].at[0]); expect(p.at[1] - s[i].at[1]).toBeCloseTo(30, 9); });
    expect(s[0].at).toEqual([2, 30]);
    expect(plan.reads.fill).toBeCloseTo(.6, 3);
    expect(plan.reads.horizon).toBeCloseTo(.5, 3);
    expect(agrees(rect(plan.reads, 'tower'), traced(plan, 'tower'))).toBe(true);
    // Stepping back with a longer lens keeps the chief and shrinks what stood nearer than it.
    const pressed = arrange(view, s, { press: 2 }), tall = (reads, name) => rect(reads, name).y1 - rect(reads, name).y0;
    expect(pressed.reads.fill).toBeCloseTo(pressed.built.fill, 3);
    expect(tall(pressed.reads, 'hut')).toBeLessThan(tall(pressed.built, 'hut') * .75);
    // A horizon that would cut the chief's head gives way.
    const cut = arrange(view, s, { fill: .9, horizon: .1 });
    expect(rect(cut.reads, 'tower').y0).toBeGreaterThan(0);
    expect(cut.reads.horizon).toBeGreaterThan(.1);
    // Walking past a thing leaves it out of the picture.
    const past = arrange(view, s, { press: .3 });
    expect(past.reads.left).toEqual(['hut', 'post']);
    expect(past.placings.map(p => p.name)).toEqual(['tower']);
  });

  it('seats the chief across the ground at its own distance', () => {
    const s = set([-3, 6]), plan = arrange(view, s, { seat: .3 });
    expect(plan.reads.seat).toBeCloseTo(.3, 3);
    expect(plan.moved.map(m => m.name)).toEqual(['tower']);
    expect(plan.moved[0].back).toBe(0);
    expect(plan.moved[0].across).toBeLessThan(0);
    expect(plan.placings[1].at).toEqual(s[1].at);
    expect(agrees(rect(plan.reads, 'tower'), traced(plan, 'tower'))).toBe(true);
  });

  it('carries the lesser things no farther than its licence', () => {
    // The hut is cut by the left edge; the post's outline runs a hair from the tower's.
    const s = set([-7, 12], [-.1, 8]), strict = arrange(view, s, { horizon: .5 }), free = arrange(view, s, { horizon: .5, licence: .3, clear: .03 });
    expect(strict.moved).toEqual([]);
    expect(strict.reads.cut).toContain('hut');
    expect(strict.reads.tangents).toBeGreaterThan(0);
    expect(free.reads.cut).not.toContain('hut');
    expect(free.reads.tangents).toBe(0);
    expect(free.moved.map(m => m.name)).not.toContain('tower');
    for (const name of ['hut', 'post']) {
      const was = rect(strict.reads, name), is = rect(free.reads, name);
      expect(Math.abs((is.x0 + is.x1) / 2 - (was.x0 + was.x1) / 2)).toBeLessThanOrEqual(.3 * view.w + 1);
    }
    // The lesser things weigh against the chief: all to one side, they are drawn back across.
    const heavy = set([6, 12], [3, 9], [9, 30]), plain = arrange(view, heavy, { horizon: .5 }), weighed = arrange(view, heavy, { horizon: .5, licence: .25 });
    expect(Math.abs(weighed.reads.lever)).toBeLessThan(Math.abs(plain.reads.lever));
    expect(weighed.moved.every(m => m.across < 0)).toBe(true);
    // A thing marked fixed is nobody's to move.
    heavy[1].fixed = true;
    expect(arrange(view, heavy, { horizon: .5, licence: .25 }).moved.map(m => m.name)).toEqual(['post']);
    expect(arrange(view, s, { horizon: .5, licence: .3, clear: .03 }).reads).toEqual(free.reads);
  });

  it('keeps the chief clear of what stands before it', () => {
    // A hut before the tower's foot hides some of it; the same hut to one side hides none.
    const before = set([2, 12]), aside = set([-5, 12]);
    expect(arrange(view, before).built.covered).toBeGreaterThan(.05);
    expect(arrange(view, aside).built.covered).toBe(0);
    // A seat is as far from one side as from the other: the side said, unless the chief is plainly
    // clearer on the other. Here the hut stands where the seat said would put the tower.
    const said = arrange(view, set([-2.5, 12]).slice(0, 2), { seat: .3 }), other = arrange(view, set([5, 12]).slice(0, 2), { seat: .3 });
    expect(said.reads.seat).toBeCloseTo(.7, 3);
    expect(said.reads.covered).toBe(0);
    expect(other.reads.seat).toBeCloseTo(.3, 3);
    // With licence, the thing in the way is carried off the chief, and no farther than the licence.
    const strict = arrange(view, before, { horizon: .5 }), free = arrange(view, before, { horizon: .5, licence: .2 });
    expect(strict.reads.covered).toBeGreaterThan(.05);
    expect(free.reads.covered).toBeLessThan(strict.reads.covered * .5);
    expect(Math.abs(rect(free.reads, 'hut').x0 - rect(strict.reads, 'hut').x0)).toBeLessThanOrEqual(.2 * view.w + 1);
    // A thing the edge cuts is not brought on if that would put it back in front of the chief.
    const wide = [before[0], { name: 'wall', terms: box('wall', [16, .5, 2]), at: [-5, 12] }], kept = arrange(view, wide, { horizon: .5, licence: .25 });
    expect(kept.reads.cut).toContain('wall');
    expect(kept.reads.covered).toBeLessThan(kept.built.covered);
    // A part weighs as the root of its surface: a small door hidden counts for more than as much plain wall.
    const front = [{ id: 'wall', op: 'add', shape: { kind: 'box', center: [0, 0, 3], size: [12, 2, 6] } }, { id: 'door', op: 'subtract', shape: { kind: 'box', center: [3, 1, 1], size: [1.2, 1, 2] } }];
    const hidden = x => arrange(view, [{ name: 'hall', chief: true, terms: front, at: [0, 30] }, { name: 'post', terms: box('post', [.9, .4, 1.9]), at: [x * 22 / 30, 22] }]).built.covered;
    expect(hidden(-3)).toBeGreaterThan(hidden(3) * 1.5);
    expect(hidden(3)).toBeGreaterThan(0);
  });

  it('untangles the lesser things from each other, the chief first', () => {
    // A hut with a door, and a post standing between the eye and the door.
    const house = [{ id: 'walls', op: 'add', shape: { kind: 'box', center: [0, 0, 1.25], size: [4, 2, 2.5] } }, { id: 'door', op: 'subtract', shape: { kind: 'box', center: [1, 1, .9], size: [.9, .6, 1.8] } }];
    const yard = [{ name: 'tower', chief: true, terms: box('tower', [3, 3, 9]), at: [2, 30] }, { name: 'hut', terms: house, at: [-3, 12] }, { name: 'post', terms: box('post', [.5, .5, 1.6]), at: [-4 * 9 / 11, 9] }];
    const strict = arrange(view, yard, { horizon: .5 }), free = arrange(view, yard, { horizon: .5, licence: .2 });
    const hidden = (plan, name) => rect(plan.reads, name).covered;
    expect(hidden(strict, 'hut')).toBeGreaterThan(.1);
    expect(strict.reads.tangled).toBeCloseTo((hidden(strict, 'hut') + hidden(strict, 'post')) / 2, 9);
    expect(strict.moved).toEqual([]);
    // With licence the post leaves the door, and stays within the licence.
    expect(hidden(free, 'hut')).toBeLessThan(hidden(strict, 'hut') * .5);
    expect(free.reads.tangled).toBeLessThan(strict.reads.tangled);
    expect(Math.abs(rect(free.reads, 'post').x0 - rect(strict.reads, 'post').x0)).toBeLessThanOrEqual(.2 * view.w + 1);
    // The chief stays first: untangling the rest hides no more of it.
    expect(free.reads.covered).toBeLessThanOrEqual(strict.reads.covered + .006);
    // A thing standing alone hides nothing and is hidden by nothing.
    expect(hidden(arrange(view, set()), 'hut')).toBe(0);
  });

  it('lets the standpoint give way before the chief is hidden', () => {
    // A low wall runs across the front of the tower. From a lower seat it hides more of the tower's foot.
    const yard = [{ name: 'tower', chief: true, terms: box('tower', [3, 3, 9]), at: [2, 30] }, { name: 'wall', terms: box('wall', [16, .5, 1.4]), at: [0, 12] }];
    const low = arrange(view, yard, { high: .6, cover: 1 }), given = arrange(view, yard, { high: .6 });
    expect(low.gave).toBe(1);
    expect(low.view.eye).toBeCloseTo(.96, 9);
    expect(low.reads.covered).toBeGreaterThan(low.built.covered * 1.4);
    // Unsaid, the chief may be hidden no more than the recipe as built hides it: the eye rises, and no more than it must.
    expect(given.gave).toBeGreaterThan(1.3);
    expect(given.reads.covered).toBeLessThanOrEqual(given.built.covered + .006);
    expect(given.view.eye).toBeLessThan(view.eye * 1.2);
    // Said, it rises until the chief is that clear, here until the eye sees the tower's foot over the wall.
    const clear = arrange(view, yard, { cover: 0 });
    expect(clear.reads.covered).toBeLessThan(.006);
    expect(clear.view.eye).toBeGreaterThan(2.3);
    expect(clear.moved).toEqual([]);
    // The horizon was said for the height said: as the eye rises the ground is given more room.
    expect(arrange(view, yard, { high: .6, horizon: .7, cover: 1 }).reads.horizon).toBeCloseTo(.7, 3);
    expect(arrange(view, yard, { high: .6, horizon: .7 }).reads.horizon).toBeLessThan(.6);
    // It does not rise where rising is not needed.
    expect(arrange(view, set(), { horizon: .5 }).gave).toBe(1);
  });

  it('measures a solid as its hand will restate it', () => {
    const s = set(), tall = s.map(p => ({ ...p, hand: { tall: 1.5 } })), a = arrange(view, s), b = arrange(view, tall);
    const height = plan => rect(plan.built, 'tower').y1 - rect(plan.built, 'tower').y0;
    expect(height(b)).toBeGreaterThan(height(a) * 1.4);
    expect(agrees(rect(b.built, 'hut'), traced(b, 'hut'))).toBe(true);
    // So the horizon gives way for the head the hand will draw, not the recipe's.
    const fitted = arrange(view, tall, { fill: .95, horizon: .5 });
    expect(traced(fitted, 'tower').y0).toBeGreaterThan(0);
  });

  it('says where a drawn card and a place in the sky are seen from the new standpoint', () => {
    const plan = arrange(view, set(), { press: 2 }), [x, y] = plan.card([[200, 60]], 5000)[0];
    expect(plan.lens).toBeGreaterThan(1.9);
    // A far card grows with the lens, about the sheet's middle and the horizon.
    expect((x - 120) / 80).toBeGreaterThan(1.9);
    expect((80 - y) / 20).toBeGreaterThan(1.9);
    expect(plan.row(80, 5000)).toBeCloseTo(80, 0);
    const sky = plan.far([200, 60]);
    expect(sky[0]).toBeCloseTo(120 + 80 * plan.lens, 3);
    expect(sky[1]).toBeCloseTo(80 - 20 * plan.lens, 3);
  });

  it('is part of a hand', () => {
    expect(readHand({ arrange: { seat: .3 } }).arrange.seat).toBe(.3);
    expect(() => readHand({ arrange: { nearer: 2 } })).toThrow(/arrangement is a row/);
    const arranging = Object.keys(HANDS).find(h => HANDS[h].arrange);
    expect(readHand(arranging).arrange).not.toBe(null);
  });
});
