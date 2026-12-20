import { describe, it, expect } from 'vitest';
import { newScene, GROUND, SKY } from './form.js';
import { resolveLight } from './light.js';
import { standSolid } from './solid.js';
import { drawLines, numberPicture, wanderNumbers } from './numbers.js';
import { STYLES, paintByNumbers } from './styles.js';
import { HANDS, readHand, restate, planeSet } from './hand.js';

const plate = () => { const s = newScene({ w: 120, h: 80, horizon: 40, eye: 1.6, scale: 1 }); s.ground({ albedo: '#a08060' }); return s; };
const tower = [{ id: 'tower', op: 'add', shape: { kind: 'box', center: [0, 0, 1.5], size: [1, 1, 3] } }];
const ball = [{ id: 'ball', op: 'add', shape: { kind: 'sphere', center: [0, 0, 1], radius: 1 } }];
// Where a thing really is in the picture: its top and bottom rows, and the middle of its top and bottom rows.
function extent(thing) {
  const rows = [];
  for (let j = 0; j < thing.mh; j++) { let n = 0, sum = 0; for (let i = 0; i < thing.mw; i++) if (thing.mask[j * thing.mw + i]) { n++; sum += thing.x0 + i; } if (n) rows.push([thing.y0 + j, sum / n, n]); }
  return { top: rows[0][0], foot: rows[rows.length - 1][0], topMid: rows[1][1], footMid: rows[rows.length - 2][1], width: Math.max(...rows.map(r => r[2])) };
}
const same = (a, b) => Buffer.from(a.buffer).equals(Buffer.from(b.buffer));

describe('a hand restates the form', () => {
  it('redraws proportions in the solid, and the light follows the redrawn form', () => {
    const stand = hand => { const s = plate(); return [s, standSolid(s, tower, { at: [0, 10], hand, name: 'tower' })]; };
    const [plainS, plain] = stand(), [tallS, tall] = stand({ tall: 1.5 }), [, bent] = stand({ lean: 15 });
    const a = extent(plain), b = extent(tall), c = extent(bent);
    // Taller rises from the same foot and gives up width for it.
    expect(b.top).toBeLessThan(a.top - 10); expect(Math.abs(b.foot - a.foot)).toBeLessThanOrEqual(1); expect(b.width).toBeLessThan(a.width);
    // Leaning carries the top across and leaves the foot where it stood.
    expect(Math.abs(c.topMid - a.topMid)).toBeGreaterThan(4); expect(Math.abs(c.footMid - a.footMid)).toBeLessThan(2);
    // The shadow is the redrawn tower's: longer for the taller one.
    const shaded = s => { const p = resolveLight(s, { az: 150, el: 35 }, { bloom: 0 }); let n = 0; for (let k = 0; k < 9600; k++) n += p.seen.owner[k] === GROUND && !p.seen.lit[k]; return n; };
    expect(shaded(tallS)).toBeGreaterThan(shaded(plainS) * 1.15);
    // The recipe is not touched: a hand is a reading of it.
    expect(tower).toHaveLength(1);
    expect(restate(tower, { tall: 1.5 }).length).toBeGreaterThan(1);
    expect(restate(tower, 'plain')).toBe(tower);
    // A long low thing leans less than an upright one.
    const wall = [{ id: 'wall', op: 'add', shape: { kind: 'box', center: [0, 0, .5], size: [12, .5, 1] } }], radius = t => restate(t, { lean: 10 }).at(-1).radius / (t[0].shape.size[2]);
    expect(radius(wall)).toBeGreaterThan(radius(tower) * 2);
  });

  it('leaves out what its tool cannot say', () => {
    const terms = [...tower, { id: 'pole', op: 'add', shape: { kind: 'capsule', a: [0, 0, 3], b: [0, 0, 4.2], radius: .05 } }];
    const kept = plate(), bare = plate();
    standSolid(kept, terms, { at: [0, 10] });
    standSolid(bare, terms, { at: [0, 10], hand: { omit: 6 } });
    const names = s => s.parts.map(p => p.name), above = 12 * 120 + 60;
    expect(names(kept)).toContain('pole'); expect(names(bare)).not.toContain('pole');
    expect(kept.owner[above]).toBeGreaterThan(2); expect(bare.owner[above]).toBe(SKY);
    // The first term is the thing itself and is never left out.
    expect(restate([terms[1], terms[0]], { omit: 50 }, 12)[0].id).toBe('pole');
  });

  it('cuts faces to a few planes, while the drawing still knows the true surface', () => {
    const round = plate(), cut = plate();
    const a = standSolid(round, ball, { at: [0, 6] }), b = standSolid(cut, ball, { at: [0, 6], hand: { planes: 6 } });
    const faces = (s, id) => { const set = new Set(); for (let k = 0; k < 9600; k++) if (s.owner[k] === id) set.add([0, 1, 2].map(c => Math.round(s.normal[3 * k + c] * 50)).join()); return set.size; };
    expect(faces(round, a.id)).toBeGreaterThan(100);
    expect(faces(cut, b.id)).toBeLessThanOrEqual(6);
    expect(round.lie).toBeUndefined(); expect(cut.lie).toBeDefined();
    // The corners of the cut are lines of the drawing; the cut makes no false outline inside the ball.
    const lines = drawLines(cut), smooth = drawLines(round);
    let inside = 0, features = 0, outlines = 0, before = 0, outlinesBefore = 0;
    for (let y = 1; y < 79; y++) for (let x = 1; x < 119; x++) {
      const k = y * 120 + x;
      if (![k, k - 1, k + 1, k - 120, k + 120, k - 121, k + 121, k - 119, k + 119].every(q => cut.owner[q] === b.id)) continue;
      inside++; features += lines.feature[k] > 0; outlines += lines.outline[k] > 0; before += smooth.feature[k] > 0; outlinesBefore += smooth.outline[k] > 0;
    }
    expect(inside).toBeGreaterThan(500); expect(before).toBe(0); expect(features).toBeGreaterThan(20); expect(outlines).toBe(outlinesBefore);
    // A box keeps its faces: they were planes already.
    const box = plate(), boxCut = plate();
    standSolid(box, tower, { at: [0, 5], turn: 30 }); standSolid(boxCut, tower, { at: [0, 5], turn: 30, hand: { planes: 6 } });
    let on = 0, off = 0;
    for (let k = 0; k < 9600; k++) if (box.owner[k] > 2) { on++; off += [0, 1, 2].some(c => Math.abs(box.normal[3 * k + c] - boxCut.normal[3 * k + c]) > .02); }
    expect(on).toBeGreaterThan(300); expect(off / on).toBeLessThan(.08);   // all but the samples on a corner itself
    expect(planeSet(6)).toHaveLength(6); expect(planeSet(14)).toHaveLength(14); expect(planeSet(18)).toHaveLength(18); expect(planeSet(26)).toHaveLength(26);
  });

  it('keeps shapes no finer than the tool and lets the whole drawing wander together', () => {
    const s = plate();
    standSolid(s, ball, { at: [-1.6, 6], name: 'ball' }); standSolid(s, tower, { at: [1.8, 8], turn: 30, name: 'tower' });
    const picture = resolveLight(s, { az: -120, el: 30 }, { bloom: 0 }), lines = drawLines(s);
    const edges = kit => { let n = 0; for (let y = 0; y < 80; y++) for (let x = 0; x < 119; x++) { const k = y * 120 + x; n += picture.seen.owner[k] === picture.seen.owner[k + 1] && kit.number[k] !== kit.number[k + 1]; } return n; };
    const fine = numberPicture(s, picture, { least: 1, lines }), broad = numberPicture(s, picture, { least: 1, tool: 4, lines });
    expect(edges(broad)).toBeLessThan(edges(fine) * .8);
    // Wandered: every plane is read from the same place, so a fill and its line move as one.
    const { numbers: moved, seen } = wanderNumbers(fine, picture.seen, { wander: 3, seed: 5 });
    let shifted = 0;
    for (let k = 0; k < 9600; k++) {
      const q = moved.from[k];
      shifted += q !== k;
      if (moved.number[k] !== fine.number[q] || seen.owner[k] !== picture.seen.owner[q] || moved.lines.outline[k] !== fine.lines.outline[q]) throw Error('planes read from different places at ' + k);
    }
    expect(shifted).toBeGreaterThan(2000);
    expect(same(wanderNumbers(fine, picture.seen, { wander: 3, seed: 5 }).numbers.from, moved.from)).toBe(true);
    expect(same(wanderNumbers(fine, picture.seen, { wander: 3, seed: 6 }).numbers.from, moved.from)).toBe(false);
    expect(same(wanderNumbers(fine, picture.seen, { wander: 0 }).numbers.number, fine.number)).toBe(true);
    // A style takes the picture's share of the hand from the plate that was built with it.
    const drawn = plate(); standSolid(drawn, ball, { at: [0, 6], hand: 'leaning' });
    const lit = resolveLight(drawn, { az: -120, el: 30 }, { bloom: 0 });
    expect(paintByNumbers(drawn, lit, { style: 'kit' }).numbers.from).toBeDefined();
    expect(paintByNumbers(drawn, lit, { style: 'kit', hand: 'plain' }).numbers.from).toBeUndefined();
  });

  it('adds nothing when plain, names a hand every style can find, and refuses a hand it cannot read', () => {
    const a = plate(), b = plate();
    standSolid(a, ball, { at: [0, 6] }); standSolid(b, ball, { at: [0, 6], hand: 'plain' });
    expect(same(a.normal, b.normal)).toBe(true); expect(same(a.dist, b.dist)).toBe(true); expect(b.lie).toBeUndefined();
    for (const style of Object.values(STYLES)) expect(Object.keys(HANDS)).toContain(style.hand);
    expect(readHand()).toEqual(readHand('plain'));
    expect(() => readHand('cubist')).toThrow(/a hand is plain/);
    expect(() => readHand({ height: 2 })).toThrow(/a hand is plain/);
    expect(() => readHand({ planes: 7 })).toThrow(/out of range/);
    expect(() => readHand({ tall: 0 })).toThrow(/out of range/);
  });
});
