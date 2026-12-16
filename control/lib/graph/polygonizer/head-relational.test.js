/**
 * head-relational — the orbit's frame in depth: the cornea hangs off the nasion by the radix; the brow hoods the eye
 * and the lateral rim sits behind it, skin and bone, in the clinic's ranges, so the globe shows from ¾ and in a
 * profile; the skull's orbit holds the globe clear of bone. The ear stands upright, in its place.
 */
import { describe, expect, it } from 'vitest';

import { relationalHead, RELATIONS, RELATION_POLES, raisedEar, corePoints, coreVajras } from './head-relational.js';
import { GLOBE, SEAT } from './head-relational-eye.js';
import { rayIn } from './head-field-view.js';

const MM = 230;
const skin = relationalHead({ sex: 'male' }), bone = relationalHead({ sex: 'male', layer: 'skull' });
const sc = skin.relational.V, P = skin.relational.points, E = P.eyeR;
// the field's front at (x, z), in mm ahead of the cornea's apex
const ahead = (h, x, z) => { const q = rayIn(h.field, { x: x * sc, y: 0, z: z * sc }, [0, 1, 0]); return q ? (q.y / sc - E.y) * MM : -Infinity; };
const most = (h, xs, z) => Math.max(...xs.map((x) => ahead(h, x, z)));
const beside = Array.from({ length: 12 }, (_, i) => P.exR.x + (4 + i) / MM);   // 4–15 mm lateral of the outer canthus

describe('the orbit in depth', () => {
  it('hangs the cornea off the nasion by the radix', () => {
    expect((P.n.y - E.y) * MM).toBeCloseTo(RELATIONS.radix * MM, 6);
    expect(RELATIONS.radix * MM).toBeGreaterThan(9);
    expect(RELATIONS.radix * MM).toBeLessThan(14);
  });
  it('sets the lateral rim behind the eye, skin and bone (Hertel: the cornea 12–20 mm ahead of the rim)', () => {
    // (the skin still behind the eye at its outer corner; the realistic head as one skin, realistic laws 2, fills the corner
    // over the rim, 3.3 mm behind the cornea where the separate lids stood 5 and more: the bone below holds Hertel's range)
    expect(most(skin, beside, P.exR.z)).toBeLessThan(-3);
    const rim = most(bone, beside, P.exR.z);
    expect(rim).toBeLessThan(-12);
    expect(rim).toBeGreaterThan(-20);
  });
  it('hoods the eye with the brow, without walling it in', () => {
    const brow = Math.max(...Array.from({ length: 18 }, (_, i) => ahead(skin, E.x, E.z + (8 + i) / MM)));
    expect(brow).toBeGreaterThan(5);
    expect(brow).toBeLessThan(16);
  });
  it('holds the globe in the skull\'s orbit, clear of bone', () => {
    const gc = { x: E.x * sc, y: (E.y - GLOBE.back) * sc, z: E.z * sc }, r = GLOBE.r * sc * 0.95;
    for (let i = 0; i < 200; i++) {
      // points spread over the globe's surface (a golden spiral), just inside it
      const t = (i + 0.5) / 200, ph = Math.acos(1 - 2 * t), th = Math.PI * (1 + Math.sqrt(5)) * i;
      const p = { x: gc.x + r * Math.sin(ph) * Math.cos(th), y: gc.y + r * Math.cos(ph), z: gc.z + r * Math.sin(ph) * Math.sin(th) };
      expect(bone.field(p)).toBeGreaterThan(0);
    }
  });
});

describe('the ear', () => {
  it('stands upright: its long axis (helix top to lobule bottom) within a few degrees of the clinic\'s floor', () => {
    const L = skin.landmarks, T = L.tragionR;
    let bot = null, lobeY = null;
    for (let z = T.z; z >= T.z - 0.04; z -= 0.0004) for (let y = T.y - 0.02; y <= T.y + 0.015; y += 0.0006)
      if (skin.field({ x: T.x + 0.004, y, z }) < 0 && (bot === null || z < bot)) { bot = z; lobeY = y; }
    const lean = (Math.atan2(lobeY - L.earTopR.y, L.earTopR.z - bot) * 180) / Math.PI;
    expect(lean).toBeGreaterThan(5);
    expect(lean).toBeLessThan(14);
    // still where it was on the face: the tragion ~76 mm behind the outer canthus
    expect((L.exR.y - T.y) * 1800).toBeGreaterThan(70);
    expect((L.exR.y - T.y) * 1800).toBeLessThan(82);
  });
});

describe('the forehead\'s furrows', () => {
  it('cuts three shallow grooves across the forehead where its lines run, and nothing without them', () => {
    const a = relationalHead({ sex: 'male' }), b = relationalHead({ sex: 'male', relations: { furrows: 1 } }), L = a.landmarks, mm = L.H / MM;
    const front = (h, z) => { const q = rayIn(h.field, { x: 0.004, y: L.g.y - 0.1, z }, [0, 1, 0]); return q ? q.y : NaN; };
    const cut = Array.from({ length: 30 }, (_, i) => (front(a, L.g.z + (8 + i) * mm) - front(b, L.g.z + (8 + i) * mm)) / mm);
    expect(Math.max(...cut)).toBeGreaterThan(0.4); expect(Math.max(...cut)).toBeLessThan(1.6);
    // (three: a groove, the skin between, the next)
    const grooves = cut.filter((c, i) => c > 0.3 && !(cut[i - 1] > 0.3)).length;
    expect(grooves).toBe(3);
    expect(front(b, L.g.z - 4 * mm)).toBe(front(a, L.g.z - 4 * mm));
  });
});

describe('the closed mouth\'s seam', () => {
  it('cuts the lip line to one depth along the lips', () => {
    const h = relationalHead({ sex: 'male' }), L = h.landmarks, mm = L.H / MM, sto = L.stomion, ch = Math.abs(L.chR.x) / mm;
    const front = (x, z) => { let y = sto.y + 15 * mm; while (h.field({ x, y, z }) > 0) y -= 0.05 * mm; return y; };
    const depths = [-0.6, -0.3, 0, 0.3, 0.6].map((u) => {
      const x = u * ch * mm, ys = Array.from({ length: 41 }, (_, k) => front(x, sto.z + (k - 20) * 0.15 * mm));
      return (Math.min(Math.max(...ys.slice(0, 8)), Math.max(...ys.slice(33))) - Math.min(...ys.slice(8, 33))) / mm;
    });
    expect(Math.min(...depths)).toBeGreaterThan(0.6);
    expect(Math.max(...depths) - Math.min(...depths)).toBeLessThan(0.7);
  });
  it('the ear RAISED to the canon (realistic laws 10): its top at the brow line, never under it; the old ear lower', () => {
    for (const sex of ['male', 'female']) {
      const was = relationalHead({ sex }).landmarks, now = relationalHead({ sex, relations: raisedEar(null, sex) }).landmarks;
      // (raised at least 3 mm, its top within ~4 mm of the glabella's level, the brows' own height; V × 1.8 m)
      expect((now.earTopR.z - was.earTopR.z) * 1.8 * 1000).toBeGreaterThan(3);
      expect(Math.abs(now.earTopR.z - now.g.z) * 1.8 * 1000).toBeLessThan(4.5);
    }
  });
});

describe('the lids\' seat', () => {
  // how far the skin stands ahead of the globe just outside a margin (head heights): a lid's thickness when it rests on
  // the globe, a tunnel's depth when the face stands proud of it
  const proud = (h, which, t, dz) => {
    const g = h.globes.find((q) => q.side === 'R'), c = h.relational.eyeRigs.find((e) => e.side === 'R').margins[which](t).c, x = c.x * sc, z = (c.z + dz) * sc;
    const front = (f) => { let y = (c.y + 0.15) * sc; while (f({ x, y, z }) > 0 && y > (c.y - 0.2) * sc) y -= 0.0001; return y; };
    return (front(h.field) - front(g.field)) / sc;
  };
  const loose = relationalHead({ sex: 'male', ears: false, globes: false }), seated = relationalHead({ sex: 'male', ears: false, globes: false, seat: true });
  it('rests the lower lid on the globe, as the upper lies, where the cheek stood proud of it', () => {
    for (const t of [0.2, 0.5, 0.8]) {
      expect(proud(loose, 'lower', t, -0.005)).toBeGreaterThan(0.05);
      expect(proud(seated, 'lower', t, -0.005)).toBeLessThan(0.03);
    }
    // (the upper lid lay on the globe already: the seat leaves its middle as it was, within its blend)
    expect(proud(seated, 'upper', 0.5, 0.004)).toBeCloseTo(proud(loose, 'upper', 0.5, 0.004), 2);
    expect(proud(seated, 'lower', 0.5, -0.005)).toBeLessThan(proud(seated, 'upper', 0.5, 0.004) + 0.01);
  });
  it('brings the eye forward, short of the glabella, and hangs the brow\'s arc and ties lower', () => {
    const P0 = seated.relational.points, cornea = (h) => h.globes.find((g) => g.side === 'R').centre.y / sc + GLOBE.back;
    const [share, behind] = SEAT.forward, room = P0.g.y - behind - P0.eyeR.y;
    // (a share of the way to the nose's tip, never nearer the glabella than `behind`)
    const dy = cornea(seated) - cornea(loose);
    expect(dy).toBeGreaterThan(0);
    expect(dy).toBeCloseTo(Math.min(share * (P0.prn.y - P0.eyeR.y), room), 9);
    expect(P0.g.y - cornea(seated)).toBeGreaterThan(behind - 1e-9);
    // (the skin about it stays: the bare wave is the same)
    const q = { x: P0.eyeR.x * sc, y: P0.eyeR.y * sc, z: (P0.eyeR.z + 0.1) * sc };
    expect(seated.bare(q)).toBe(loose.bare(q));
    const [A, B] = [loose, seated].map((h) => h.relational.bridge);
    expect(A.arcs.R.K.z - B.arcs.R.K.z).toBeCloseTo(SEAT.brow[0], 9);
    expect(A.sides.R.head.z - B.sides.R.head.z).toBeCloseTo(SEAT.brow[1], 9);
    expect(A.sides.R.tail.z - B.sides.R.tail.z).toBeCloseTo(SEAT.brow[1], 9);
  });
});

describe('the face\'s muscles (FACS action units: face-acting/facs.js)', () => {
  const rest = relationalHead({ sex: 'male', ears: false, globes: false }).relational.rest;
  const moved = (actions) => relationalHead({ sex: 'male', ears: false, globes: false, actions }).relational.moved;
  const d = (A, name, k, ax) => (A[name][k][ax] - rest[name][k][ax]) * MM;
  it('pull the mouth\'s corner by its muscle, one side alone by the side\'s own, and leave the brows', () => {
    const f = moved({ frown: 1 }), fl = moved({ frownL: 1 }), s = moved({ stretch: 1 });
    // (the corner is each lower lip's first bead: down for the depressor, out for the risorius)
    expect(d(f, 'lowerLipL', 'a', 'z')).toBeLessThan(-3); expect(d(f, 'lowerLipR', 'a', 'z')).toBeLessThan(-3);
    expect(d(fl, 'lowerLipL', 'a', 'z')).toBeLessThan(-3); expect(d(fl, 'lowerLipR', 'a', 'z')).toBeCloseTo(0, 9);
    expect(Math.abs(s.lowerLipR.a.x) - Math.abs(rest.lowerLipR.a.x)).toBeGreaterThan(3 / MM);
    expect(d(f, 'browPad', 'a', 'z')).toBe(0);
  });
  it('draw the nose\'s wings up for the sneer, and push the lower lip up from the chin for the mentalis', () => {
    expect(d(moved({ sneer: 1 }), 'nostrilR', 'c', 'z')).toBeGreaterThan(3);
    const c = moved({ chinRaise: 1 });
    expect(d(c, 'lowerLipBodyR', 'c', 'z')).toBeGreaterThan(2);
    // (the chin itself is bone: the mentalis moves the soft tissue over it)
    expect(d(c, 'chin', 'c', 'z')).toBe(0);
  });
  it('shape the lips for speech: rounded forward and in, turned out, the lower under the teeth, parted, the bone still', () => {
    // (each lip's middle is its vajras' last bead, its corner the first)
    const pk = moved({ pucker: 1 }), fn = moved({ funnel: 1 }), rl = moved({ rollLower: 1 }), lp = moved({ lipsPart: 1 });
    expect(d(pk, 'upperLipR', 'c', 'y')).toBeGreaterThan(5); expect(d(pk, 'lowerLipR', 'c', 'y')).toBeGreaterThan(5);
    expect(Math.abs(rest.lowerLipR.a.x) - Math.abs(pk.lowerLipR.a.x)).toBeGreaterThan(5 / MM);
    expect(d(fn, 'upperLipR', 'c', 'z')).toBeGreaterThan(2); expect(d(fn, 'lowerLipR', 'c', 'z')).toBeLessThan(-2);
    expect(d(rl, 'lowerLipR', 'c', 'y')).toBeLessThan(-3); expect(d(rl, 'lowerLipR', 'c', 'z')).toBeGreaterThan(2); expect(d(rl, 'upperLipR', 'c', 'y')).toBe(0);
    expect(d(lp, 'upperLipR', 'c', 'z')).toBeGreaterThan(2); expect(d(lp, 'lowerLipR', 'c', 'z')).toBeLessThan(-2); expect(d(lp, 'lowerLipR', 'a', 'z')).toBe(0);
    for (const A of [pk, fn, rl, lp]) { expect(d(A, 'chin', 'c', 'z')).toBe(0); expect(d(A, 'browPad', 'a', 'z')).toBe(0); }
  });
});

describe('the lateral periorbital fill (realistic laws 16, the `periorbital` relation)', () => {
  // (the female pole: the fill's beads read off her outer canthus; the procedure is one for either pole)
  const rel = { ...RELATIONS, ...RELATION_POLES.female }, P = corePoints(rel);
  const names = (V) => V.map((w) => w.name);
  it('adds nothing absent: no bead, the rest as it was', () => {
    expect(coreVajras(P, rel)).toEqual(coreVajras(P, { ...rel, periorbital: 0 }));
    expect(names(coreVajras(P, rel)).some((n) => /^periorbital/.test(n))).toBe(false);
  });
  it('stands beside each eye: outside the globe\'s limb, inside the face\'s outline, mirrored, around the canthus\'s height', () => {
    const V = coreVajras(P, { ...rel, periorbital: 1 }), pads = V.filter((w) => /^periorbital[LR]$/.test(w.name));
    expect(pads.map((w) => w.name).sort()).toEqual(['periorbitalL', 'periorbitalR']);
    for (const w of pads) {
      const s = w.name.slice(-1), e = P[`eye${s}`], ex = P[`ex${s}`], zy = P[`zy${s}`], sx = Math.sign(e.x);
      for (const p of [w.a, w.c]) { expect(sx * (p.x - e.x)).toBeGreaterThan(GLOBE.r); expect(Math.abs(p.x)).toBeLessThan(Math.abs(zy.x)); }
      expect(Math.abs(w.c.z - ex.z)).toBeLessThan(0.02);
      expect(w.group).toBe('soft');
    }
    const [L, R] = ['L', 'R'].map((s) => pads.find((w) => w.name.endsWith(s)));
    for (const k of ['a', 'c', 'b']) { expect(L[k].x).toBeCloseTo(-R[k].x, 9); expect(L[k].y).toBeCloseTo(R[k].y, 9); expect(L[k].z).toBeCloseTo(R[k].z, 9); }
  });
});

describe('the flatter midface (realistic laws 22, the `midfaceFlat` relation)', () => {
  // (the female pole: the procedure is one for either pole)
  const rel = { ...RELATIONS, ...RELATION_POLES.female }, P = corePoints(rel);
  const bead = (V, n) => V.find((w) => w.name === n);
  it('adds nothing absent', () => {
    expect(coreVajras(P, rel)).toEqual(coreVajras(P, { ...rel, midfaceFlat: 0 }));
  });
  it('thins the nasolabial pad and the fold\'s middle and sets them back, mirrored; their ends and every other mass kept', () => {
    const V0 = coreVajras(P, rel), V1 = coreVajras(P, { ...rel, midfaceFlat: 1 });
    for (const s of ['L', 'R']) {
      const n0 = bead(V0, `nasolabial${s}`), n1 = bead(V1, `nasolabial${s}`), f0 = bead(V0, `fold${s}`), f1 = bead(V1, `fold${s}`);
      n0.r.forEach((r, i) => expect(n1.r[i]).toBeLessThan(r)); expect(n1.c.y).toBeLessThan(n0.c.y); expect(n1.a).toEqual(n0.a); expect(n1.b).toEqual(n0.b);
      expect(f1.r[1]).toBeLessThan(f0.r[1]); expect(f1.r[0]).toBe(f0.r[0]); expect(f1.r[2]).toBe(f0.r[2]); expect(f1.c.y).toBeLessThan(f0.c.y); expect(f1.b).toEqual(f0.b);
    }
    const rest = (V) => V.filter((w) => !/^(nasolabial|fold)[LR]$/.test(w.name));
    expect(rest(V1)).toEqual(rest(V0));
    const [L, R] = ['L', 'R'].map((s) => bead(V1, `nasolabial${s}`));
    for (const k of ['a', 'c', 'b']) { expect(L[k].x).toBeCloseTo(-R[k].x, 9); expect(L[k].y).toBeCloseTo(R[k].y, 9); }
  });
});

describe('seated globe projection', () => {
  for (const [sex, projection] of [['male', 0.0076], ['female', 0.0056]]) {
    it('moves the ' + sex + ' globes forward while preserving spacing, corners, blink and gaze', () => {
      const build = (globeProjection, actions) => relationalHead({
        sex, seat: 2, ears: false, actions, eyes: { gazeYaw: 15 },
        relations: { restLids: 1, orbitalWrap: 1, globeProjection },
      });
      const old = build(0), next = build(projection), blink = build(projection, { blink: 1 });
      for (const [i, g] of next.globes.entries()) {
        const prior = old.globes[i];
        expect(g.centre.y - prior.centre.y).toBeCloseTo(projection * next.relational.V, 8);
        expect(g.centre.x).toBe(prior.centre.x);
        expect(g.centre.z).toBe(prior.centre.z);
        expect(g.gaze).toEqual(prior.gaze);
        expect(blink.eyes[i].open).toBe(0);
        for (const key of ['en', 'ex', 'fz', 'malar']) {
          const id = key + g.side;
          expect(next.landmarks[id]).toEqual(old.landmarks[id]);
        }
      }
    });
  }
});

describe('resting jaw balance', () => {
  it('sets the chin back more than the lip, keeping the mouth seam and hinge fixed', () => {
    const old = corePoints(), next = corePoints({ jawBalance: 1 });
    for (const k of ['ls', 'sto', 'condyleR', 'condyleL', 'sn']) expect(next[k]).toEqual(old[k]);
    const shift = old.pg.y - next.pg.y;
    expect(shift).toBeGreaterThan(old.li.y - next.li.y);
    expect(next.li.y).toBeLessThan(old.li.y);
    for (const k of ['me', 'gn', 'mentL', 'mentR']) expect(old[k].y - next[k].y).toBeCloseTo(shift, 9);
    expect(corePoints({ chin: -0.04, jawBalance: 1 }).pg).toEqual(corePoints({ chin: -0.04 }).pg);
  });
  it('tapers wide angles while retaining width control and symmetry', () => {
    const wide = corePoints({ jaw: 0.82, jawBalance: 1 });
    expect(wide.goR.x).toBeLessThan(corePoints({ jaw: 0.82 }).goR.x);
    expect(wide.goR.x).toBeGreaterThan(corePoints({ jaw: 0.7, jawBalance: 1 }).goR.x);
    expect(wide.goR.x).toBe(-wide.goL.x);
    expect(corePoints({ jaw: 0.62, jawBalance: 1 }).goR).toEqual(corePoints({ jaw: 0.62 }).goR);
  });
});

describe('lower cheek bevel', () => {
  for (const jaw of [0, 0.6]) {
    it('follows the jaw at ' + jaw + ' without carving the lip, chin or hinge', () => {
      const build = jowlBevel => relationalHead({
        sex: 'male', actions: { jaw }, ears: false, relations: { jowlBevel },
      });
      const before = build(0), after = build(0.012), v = before.relational.V;
      const delta = p => (after.bare(p) - before.bare(p)) / v;
      for (const key of ['li', 'pg', 'goR', 'condyleR']) expect(delta(before.points[key])).toBe(0);
      const corner = before.points.chR;
      const p = { x: corner.x + 0.05 * v, y: corner.y - (0.035 + jaw * 0.06) * v,
        z: corner.z - (0.04 + jaw * 0.1) * v };
      expect(delta(p)).toBeGreaterThan(0.001);
      expect(delta(p)).toBeLessThanOrEqual(0.012);
      expect(delta({ ...p, x: -p.x })).toBeCloseTo(delta(p), 8);
    });
  }
});

describe('profile refinement', () => {
  for (const sex of ['male', 'female']) {
    it('inclines the ' + sex + ' ear while preserving its height span', () => {
      const build = (earProfile, earDrop) => relationalHead({ sex, relations: {
        ...raisedEar({}, sex), earRelief: 1, earProfile, earDrop,
      } }).landmarks;
      const drop = sex === 'male' ? 4 : 0;
      const a = build(0, 0), b = build(1, drop / MM);
      const mm = MM / sc;
      expect(b.earTopR.y - b.tragionR.y).toBeLessThan(a.earTopR.y - a.tragionR.y);
      for (const key of ['earTopR', 'tragionR']) {
        expect(Math.abs((a[key].z - b[key].z) * mm - drop)).toBeLessThan(1);
      }
    });
  }
  it('advances the lips without moving the teeth, corners or chin', () => {
    const a = corePoints({ jawBalance: 1 }), b = corePoints({ jawBalance: 1, lipAdvance: 0.009 });
    expect(b.ls.y - a.ls.y).toBeCloseTo(0.009, 8);
    expect(b.li.y).toBeGreaterThan(a.li.y);
    expect(b.li.y).toBeLessThan(b.ls.y);
    for (const k of ['inc', 'chR', 'chL', 'pg', 'me']) expect(b[k]).toEqual(a[k]);
  });
});

describe('side cheek tension', () => {
  for (const sex of ['male', 'female']) for (const cheeks of [0, 0.45]) {
    it('softens the ' + sex + ' side wall at fullness ' + cheeks + ' while preserving the jaw', () => {
      const build = cheekTension => relationalHead({ sex, ears: false,
        relations: { cheeks, cheekPlane: true, cheekTension } });
      const a = build(0), b = build(1), v = a.relational.V;
      const { goR, chR, zyR } = a.points;
      for (const key of ['goR', 'chR', 'pg', 'zyR', 'eyeR']) {
        expect(b.bare(a.points[key])).toBe(a.bare(a.points[key]));
      }
      // Trace horizontal sections from the hinge toward the mouth. Compare
      // changes of slope along the side, stopping before the lip turn.
      const bend = [0, 0];
      for (const h of [0.25, 0.4, 0.55, 0.7]) {
        const z = goR.z + h * (zyR.z - goR.z);
        const rows = [a, b].map((head, i) => {
          const row = [];
          for (let j = 0; j < 16; j++) {
            const y = goR.y + (chR.y - goR.y) * j / 20;
            let lo = 0.1, hi = 0.48;
            for (let step = 0; step < 14; step++) {
              const mid = (lo + hi) / 2;
              if (head.bare({ x: mid * v, y, z }) < 0) lo = mid;
              else hi = mid;
            }
            row.push(lo);
            if (j >= 2) bend[i] += Math.abs(lo - 2 * row[j - 1] + row[j - 2]);
          }
          return row;
        });
        expect(Math.max(...rows[0].map((x, j) => Math.abs(x - rows[1][j])))).toBeLessThan(0.006);
      }
      expect(bend[1]).toBeLessThan(bend[0]);
    });
  }
});

describe('female outer orbit taper', () => {
  for (const blink of [0, 1]) {
    it('eases the outer corner while keeping the eye and upper forehead at blink ' + blink, () => {
      const build = outerOrbitTaper => relationalHead({
        sex: 'female', ears: false, actions: { blink },
        relations: { temple: 1, frontalPlane: 1, periorbital: 1, outerOrbitTaper },
      });
      const a = build(0), b = build(1), v = a.relational.V;
      for (const key of ['eyeR', 'eyeL', 'exR', 'exL', 'malarR', 'fzR']) {
        expect(b.points[key]).toEqual(a.points[key]);
      }
      for (const side of [1, -1]) {
        const ex = a.points[side > 0 ? 'exR' : 'exL'];
        const p = { ...ex, x: ex.x + side * 0.03 * v };
        const recession = (b.bare(p) - a.bare(p)) / v;
        expect(recession).toBeGreaterThan(0);
        expect(recession).toBeLessThan(0.008);
        const forehead = { ...p, z: p.z + 0.21 * v };
        expect(b.bare(forehead)).toBeCloseTo(a.bare(forehead), 6);
      }
    });
  }
});

describe('female cheekbone projection', () => {
  for (const [cheeks, setback] of [[0, 0.008], [0.45, 0.018]]) {
    for (const smile of [0, 0.7]) {
      it('eases the ridge at fullness ' + cheeks + ' and smile ' + smile, () => {
        const build = malarSetback => relationalHead({
          sex: 'female', ears: false, actions: { smile },
          relations: { cheeks, malarSetback, outerOrbitTaper: 1, cheekTension: 1 },
        });
        const a = build(0), b = build(setback), v = a.relational.V;
        for (const side of ['L', 'R']) {
          for (const key of ['zy', 'eye', 'ex', 'go']) {
            expect(b.points[key + side]).toEqual(a.points[key + side]);
          }
          const m = a.points['malar' + side], revised = b.points['malar' + side];
          expect(revised.x).toBe(m.x);
          expect(revised.z).toBe(m.z);
          expect(m.y - revised.y).toBeCloseTo(setback * v, 6);
          const surface = head => {
            let lo = m.y - 0.15 * v, hi = m.y + 0.25 * v;
            for (let i = 0; i < 16; i++) {
              const y = (lo + hi) / 2;
              if (head.field({ ...m, y }) < 0) lo = y;
              else hi = y;
            }
            return lo;
          };
          const shift = (surface(a) - surface(b)) / v;
          expect(shift).toBeGreaterThan(0);
          expect(shift).toBeLessThan(setback);
        }
      });
    }
  }
});

describe('upper forehead support', () => {
  for (const furrows of [0, 0.8]) {
    it('advances the outer forehead more than the centre with furrows ' + furrows, () => {
      const build = foreheadLift => relationalHead({ sex: 'female', ears: false,
        relations: { foreheadLift, furrows, frontalPlane: 1, temple: 1, outerOrbitTaper: 1 } });
      const a = build(0), b = build(1), mm = a.relational.V / 230;
      const front = (h, x, height) => {
        const z = a.points.g.z + height * mm;
        let lo = 0, hi = 150;
        for (let i = 0; i < 18; i++) {
          const y = (lo + hi) / 2;
          if (h.field({ x: x * mm, y: y * mm, z }) < 0) lo = y;
          else hi = y;
        }
        return lo;
      };
      for (const x of [-45, 0, 45]) {
        const shift = front(b, x, 55) - front(a, x, 55);
        expect(shift).toBeGreaterThan(x === 0 ? 2 : 4);
        expect(shift).toBeLessThan(x === 0 ? 3 : 6);
        expect(front(b, x, 0)).toBe(front(a, x, 0));
      }
      for (const key of ['eyeL', 'eyeR', 'fzR', 'vertex', 'malarR']) {
        expect(b.field(a.points[key])).toBe(a.field(a.points[key]));
      }
    });
  }
});

describe('lower cheek redistribution and jaw support', () => {
  for (const sex of ['male', 'female']) {
    for (const cheeks of [0, 0.65]) {
      it('draws the ' + sex + ' pad back at fullness ' + cheeks + ' without lowering the fold', () => {
        const build = jowlPull => relationalHead({ sex, ears: false, relations: { cheeks, jowlPull } });
        const a = build(0), b = build(0.014);
        for (const side of ['L', 'R']) {
          const part = (head, name) => head.vajras.find(q => q.name === name + side);
          expect(part(b, 'cheekUp')).toEqual(part(a, 'cheekUp'));
          for (const [name, point, shift] of [['cheekLo', 'c', 0.014], ['cheekBelly', 'c', 0.007], ['fold', 'b', 0.007]]) {
            const before = part(a, name), after = part(b, name);
            expect(after.r).toEqual(before.r);
            expect(after[point].z).toBe(before[point].z);
            expect(after[point].x).toBe(before[point].x);
            expect(before[point].y - after[point].y).toBeCloseTo(shift, 7);
          }
        }
      });
    }
    for (const jaw of [0, 0.5]) {
      it('preserves the ' + sex + ' hinge, teeth and lip anchors at jaw ' + jaw, () => {
        const build = (cheekSupport, jawRetreat) => relationalHead({ sex, ears: false,
          actions: { jaw }, relations: { cheekSupport, jawRetreat, cheekTension: 1, jowlPull: 0.014 } });
        const a = build(0, 0), b = build(0.0105, 0), c = build(0, 0.011), d = build(0.0105, 0.011);
        for (const key of ['goR', 'condyleR', 'inc', 'sto', 'chR', 'li', 'ls']) {
          expect(a.points[key]).toBeDefined();
          for (const h of [b, c, d]) expect(h.points[key]).toEqual(a.points[key]);
        }
        const teeth = h => h.vajras.filter(q => q.group === 'teeth');
        expect(teeth(a).length).toBeGreaterThan(0);
        expect(teeth(d)).toEqual(teeth(a));
        expect(a.points.pg).toEqual(b.points.pg);
        expect(c.points.pg).toEqual(d.points.pg);
        if (!jaw) {
          const v = a.relational.V, { goR, chR, zyR } = a.points;
          expect((a.points.pg.y - c.points.pg.y) / v).toBeCloseTo(0.011 * 2 / 3, 6);
          expect((a.points.mentR.y - c.points.mentR.y) / v).toBeCloseTo(0.011, 6);
          const p = { x: chR.x + 0.1 * v, y: goR.y + 0.43 * (chR.y - goR.y),
            z: goR.z + 0.45 * (zyR.z - goR.z) };
          for (const [before, after] of [[a, b], [c, d]]) {
            expect((before.bare(p) - after.bare(p)) / v).toBeCloseTo(0.0105, 6);
          }
        }
      });
    }
  }
});

describe('young lower cheek contour', () => {
  for (const sex of ['male', 'female']) {
    it('eases the ' + sex + ' lower fold without changing the upper cheek or skeletal points', () => {
      const build = youthJowl => relationalHead({ sex, ears: false, relations: { youthJowl, maleJowl: sex === 'male' ? 2 : 0 } });
      const before = build(0), after = build(1);
      expect(after.points).toEqual(before.points);
      for (const side of ['L', 'R']) {
        const part = (head, name) => head.vajras.find(q => q.name === name + side);
        expect(part(after, 'cheekUp')).toEqual(part(before, 'cheekUp'));
        expect(part(after, 'fold').b.z).toBeGreaterThan(part(before, 'fold').b.z);
        expect(part(after, 'fold').r[2]).toBeLessThan(part(before, 'fold').r[2]);
        expect(part(after, 'cheekLo').c.y).toBeLessThan(part(before, 'cheekLo').c.y);
      }
    });
  }
});

describe('female profile and rear cheek contour', () => {
  it('moves the ear with its hinge and softens the rear cheek on both sides', () => {
    const build = relations => relationalHead({ sex: 'female', ears: false, relations });
    const original = build({}), shifted = build({ earAdvance: 0.011 });
    const shaped = build({ earAdvance: 0.011, cheekBlend: 1 });
    const v = shaped.relational.V;
    expect(shaped.points).toEqual(original.points);
    for (const [i, sign] of [[0, -1], [1, 1]]) {
      const ear = shaped.earFields[i].tragion;
      expect(ear).toEqual(shifted.earFields[i].tragion);
      expect((ear.y - original.earFields[i].tragion.y) / v).toBeCloseTo(0.011, 5);
      const delta = (drop, forward = 0.12) => {
        const p = { x: sign * shaped.points.zyR.x, y: forward * v, z: shaped.points.eyeR.z - v * drop };
        return shaped.field(p) - shifted.field(p);
      };
      expect(delta(0.065)).toBeGreaterThan(0);
      expect(delta(0.17)).toBeLessThan(0);
      expect(delta(0.31)).toBe(0);
      expect(delta(0.17, 0.36)).toBe(0);
    }
  });
});
