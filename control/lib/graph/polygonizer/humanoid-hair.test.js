// humanoid-hair.test.js — the HAIR LIBRARY: the hairstyle lab's styles and controls as closed, address-following masses on
// the landmark head. The legacy pin (crop / swept / bob are the bytes the head grew before the library), one style per
// builder path at its defaults and at both combined extremes, on alternating heads (finite, closed, the eyes read, a cap
// reads from the back, the head itself unchanged), what each control means, and the resolver's words.
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { humanoidHead, humanoidAnchors, HAIR_STYLES } from './humanoid-head.js';
import { HAIR, HAIR_KEYS, HAIR_RANGES, HAIR_LIBRARY, HAIR_STYLE_NAMES, HAIR_COLLECTIONS, resolveHair, validateHair, hairWarnings } from './humanoid-hair.js';
import { humanoidPlan } from './humanoid-plan.js';
import { expandPlan } from './station-loft-plan.js';
import { compileLayered, auditLayered } from './station-loft.js';
import { layeredExposure } from './station-loft-exposure.js';

const PRESETS = ['male', 'female'];
const sha = (v) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
const closed = (recipe, dials = {}) => Object.entries(auditLayered(compileLayered(recipe, dials))).filter(([, r]) => !r.pass).map(([n]) => n);
const isHair = (k) => k.startsWith('hair');
const HAIR_PARTS = ['hairCap', 'hairFall', 'hairTail'];
const lo = Object.fromEntries(HAIR_KEYS.map((k) => [k, HAIR_RANGES[k][0]])), hi = Object.fromEntries(HAIR_KEYS.map((k) => [k, HAIR_RANGES[k][1]]));
/** the world-space points of one pinned part */
const world = (head, part) => { const m = compileLayered(head); return m.pointIds.map((id, i) => (id.startsWith(`${part}/`) ? m.vertices[i] : null)).filter(Boolean); };
/** a part's RING points: its two cap points left out (the cap's crown point is a fixed constant, never a measure) */
const rings = (head, part) => { const m = compileLayered(head); return m.pointIds.map((id, i) => (id.startsWith(`${part}/st`) ? m.vertices[i] : null)).filter(Boolean); };
/** the radius of one ring of a pinned part: the largest distance of its points from their centroid */
const ringR = (head, part, st) => { const m = compileLayered(head); const ps = m.pointIds.map((id, i) => (id.startsWith(`${part}/${st}.`) ? m.vertices[i] : null)).filter(Boolean); const c = ps.reduce((s, p) => s.map((v, k) => v + p[k] / ps.length), [0, 0, 0]); return Math.max(...ps.map((p) => Math.hypot(...p.map((v, k) => v - c[k])))); };
const zMin = (pts) => Math.min(...pts.map((p) => p[2])), zMax = (pts) => Math.max(...pts.map((p) => p[2])), yMin = (pts) => Math.min(...pts.map((p) => p[1]));
const withoutHair = (head) => Object.fromEntries(Object.entries(head.parts).filter(([k]) => !isHair(k)));
const locksOf = (head) => Object.keys(head.parts).filter((k) => k.startsWith('hairLock'));
// The library is data on a few builder paths: the base mass (none / cap / fall / tail / locks), the tail's or the locks'
// own kind, and whether the style is a pinned legacy one (its controls read relative to 1). One style per path, the first
// of each in library order, chosen here rather than by hand; a new style is covered by the path it runs through.
const pathOf = (id) => { const s = HAIR_LIBRARY[id]; return [s.base, s.locks?.kind ?? s.tail?.kind ?? (s.combBack ? 'combBack' : ''), s.legacy ? 'legacy' : ''].join('/'); };
const STYLE_SAMPLE = Object.values(Object.groupBy(HAIR_STYLE_NAMES, pathOf)).map((g) => g[0]);

// the bytes `hairMass` grew on 2026-09-26, before the library: the same three styles at every control 1 must be these
// (re-pinned 2026-10-05: the cap rides the head, and the fitted forehead now stands upright and the brow's end reads its
// own landmark, so every cap's points moved with the surface; then the cap's bands split on their outward diagonals,
// station-loft-detail.js loftParts `convex`, so its left half no longer sinks into the skull; the library's styles still
// grow these three at control 1)
const LEGACY = {
  'male/crop/round': '222f04ad51e8b808d769baa24b7cc12cfbcb7b0fce7b6a99c19f77882e1771a1',
  'male/crop/lowpoly': '222f04ad51e8b808d769baa24b7cc12cfbcb7b0fce7b6a99c19f77882e1771a1',
  'male/swept/round': 'c2046e2f1d18057e8d9762f2817d3dd0f29108229a1a600da756cf1b588a17f6',
  'male/swept/lowpoly': 'c2046e2f1d18057e8d9762f2817d3dd0f29108229a1a600da756cf1b588a17f6',
  'male/bob/round': '9634ec17b451dcc09c1f029d1abe3051e520698b66c3418f65fce0b4ef3dbc5b',
  'male/bob/lowpoly': '9634ec17b451dcc09c1f029d1abe3051e520698b66c3418f65fce0b4ef3dbc5b',
  'female/crop/round': '842e09eaa1f38f811b836e13da0d5b95a7d7d43721c9e2e82b460e40002a7706',
  'female/crop/lowpoly': '842e09eaa1f38f811b836e13da0d5b95a7d7d43721c9e2e82b460e40002a7706',
  'female/swept/round': '0f59672bf2fa67c2855aedad488ca36cb49fd0c7e5340109483eef676f75a4b8',
  'female/swept/lowpoly': '0f59672bf2fa67c2855aedad488ca36cb49fd0c7e5340109483eef676f75a4b8',
  'female/bob/round': '2dc5f9201f962157b0af1e886c35492aa0227aacd10a0ce1e075ddc856391ac1',
  'female/bob/lowpoly': '2dc5f9201f962157b0af1e886c35492aa0227aacd10a0ce1e075ddc856391ac1',
};

describe('the legacy pin: crop, swept and bob are the bytes the head grew before the library', () => {
  for (const [key, hash] of Object.entries(LEGACY)) {
    const [preset, hair, register] = key.split('/');
    it(key, () => {
      expect(sha(humanoidHead({ preset, hair, register }).parts.hairCap)).toBe(hash);
      expect(sha(humanoidHead({ preset, hair: { style: hair }, register }).parts.hairCap)).toBe(hash);
      expect(humanoidHead({ preset, hair, register }).parts.hairFall).toBeUndefined();
    });
  }
});

describe('the words', () => {
  it('the library: every style has a collection, a base and its controls; the id list is the head\'s HAIR_STYLES', () => {
    expect([...HAIR_STYLES]).toEqual([...HAIR_STYLE_NAMES]); expect(HAIR_STYLES).toContain('none');
    for (const [id, s] of Object.entries(HAIR_LIBRARY)) { expect(['any', 'male', 'female']).toContain(s.collection); expect(['none', 'cap', 'fall', 'tail', 'locks']).toContain(s.base); for (const c of s.controls) expect(HAIR_KEYS).toContain(c); if (id !== 'none') { expect(s.low).toHaveLength(9); expect(s.controls).toContain('definition'); } if (s.collection === 'female') expect(s.controls).toContain('part'); }
    expect(HAIR_COLLECTIONS.male).toContain('taper'); expect(HAIR_COLLECTIONS.male).toContain('animeShort'); expect(HAIR_COLLECTIONS.female).toContain('ponytail'); expect(HAIR_COLLECTIONS.female).toContain('animeBob');
    expect(HAIR_KEYS).toHaveLength(19);
    expect(validateHair({ style: 'animeBob', asymmetry: 0, lineup: 0 })).toEqual([]);   // the two that may switch off
    expect(validateHair({ style: 'bob', volume: 0 })[0]).toMatch(/> 0/);
  });
  it('resolves a word, an object or a list; the style defaults to swept; controls compose by product', () => {
    expect(resolveHair('ponytail')).toMatchObject({ style: 'ponytail', length: 1, tail: 1 });
    expect(resolveHair({ style: 'bob', length: 1.2 })).toMatchObject({ style: 'bob', length: 1.2 });
    expect(resolveHair(['long', { length: 1.2 }, { length: 1.1, fringe: 0.8 }])).toMatchObject({ style: 'long', length: 1.32, fringe: 0.8 });
    expect(resolveHair({ fall: 1.1 })).toMatchObject({ style: 'swept', length: 1.1, graduation: 1.1, wave: 1.1 });
    expect(resolveHair(undefined).style).toBe('swept');
  });
  it('refuses an unknown style or control or a bad ratio by name; ranges and idle controls advise', () => {
    expect(validateHair('mohawk')[0]).toMatch(/unknown style 'mohawk'/);
    expect(validateHair({ style: 'bob', lenght: 1.1 })[0]).toMatch(/unknown control/);
    expect(validateHair(['bob', { length: 0 }])[0]).toMatch(/> 0/);
    expect(validateHair(['bob', { length: 1.2 }])).toEqual([]);
    expect(hairWarnings(resolveHair(['bob', { length: 1.2 }]))).toEqual([]);
    expect(hairWarnings(resolveHair(['bob', { length: 1.8 }]))[0]).toMatch(/hair\.length 1\.8 .*\[0\.6, 1\.5\]/);
    expect(hairWarnings(resolveHair(['buzz', { length: 1.2, tail: 1.2 }]))[0]).toMatch(/hair\.length, hair\.tail have no effect on 'buzz'/);
    expect(() => humanoidHead({ hair: 'mohawk' })).toThrow(/unknown hair/);
  });
});

describe('one style per builder path, at its defaults and at both combined extremes', () => {
  // the head alternates across style × setting, so each path meets both heads and each setting both heads
  STYLE_SAMPLE.forEach((style, si) => [['defaults', {}], ['all low', lo], ['all high', hi]].forEach(([label, controls], li) => {
    const preset = PRESETS[(si + li) % 2];
    it(`${preset} · ${style} · ${label}`, () => {
      const bare = humanoidHead({ preset, hair: 'none' }), head = humanoidHead({ preset, hair: [style, controls] });
      const base = HAIR_LIBRARY[style].base;
      expect(!!head.parts.hairCap).toBe(base !== 'none'); expect(!!head.parts.hairFall).toBe(base === 'fall'); expect(!!head.parts.hairTail).toBe(base === 'tail');
      expect(locksOf(head).length).toBe(base === 'locks' ? (style === 'animeShort' ? 25 : 20) : 0);
      expect(withoutHair(head)).toEqual(withoutHair(bare));   // hair adds parts; it never moves the head
      expect(head.joints).toEqual(bare.joints);
      for (const part of Object.keys(head.parts).filter(isHair)) for (const o of Object.values(head.parts[part].offsets)) expect(o.every(Number.isFinite)).toBe(true);
      expect(closed(head)).toEqual([]); expect(closed(head, { jawOpen: 25 })).toEqual([]);
      const ex = layeredExposure(compileLayered(head), { res: 256 });
      for (const eye of ['eyeR', 'eyeL']) expect(ex.parts[eye].flag).toBe('reads');
      if (head.parts.hairCap && label === 'defaults') expect(ex.parts.hairCap.visible.back).toBeGreaterThan(0.25);
      if (base !== 'none') { expect(head.hairMeasures.top_m).toBeGreaterThan(0); expect(Number.isFinite(head.hairMeasures.hem_m)).toBe(true); }
      expect(head.hair.style).toBe(style);
    });
  }));
  it('the hero wears a style of every path: the plan closes and the hair never moves a joint', () => {
    const plain = humanoidPlan({ preset: 'female', hair: 'none' });
    for (const style of STYLE_SAMPLE.filter((id) => HAIR_LIBRARY[id].base !== 'none')) {
      const plan = humanoidPlan({ preset: 'female', hair: [style, { length: 1.3 }] });
      expect(plan.joints).toEqual(plain.joints); expect(closed(expandPlan(plan))).toEqual([]);
      expect(plan.include[0].hair.style).toBe(style); expect(plan.include[0].hairMeasures.top_m).toBeGreaterThan(0);
    }
  });
});

describe('what each control means', () => {
  // each control's test runs once, the head alternating by test index
  let n = 0;
  const on = (title, fn) => { const preset = PRESETS[n++ % 2]; it(`${preset}: ${title}`, () => fn(preset, humanoidAnchors(preset))); };
  on(`length lowers the hem of a fall and lengthens a tail; volume raises the top`, (preset, a) => {
    const short = humanoidHead({ preset, hair: ['long', { length: 0.7 }] }), long = humanoidHead({ preset, hair: ['long', { length: 1.4 }] });
    expect(zMin(world(long, 'hairFall'))).toBeLessThan(zMin(world(short, 'hairFall')) - 0.05);
    expect(long.hairMeasures.hem_m).toBeLessThan(short.hairMeasures.hem_m);
    const t1 = humanoidHead({ preset, hair: ['ponytail', { length: 0.7 }] }), t2 = humanoidHead({ preset, hair: ['ponytail', { length: 1.4 }] });
    expect(zMin(world(t2, 'hairTail'))).toBeLessThan(zMin(world(t1, 'hairTail')) - 0.04);
    const flat = humanoidHead({ preset, hair: ['crop', { volume: 0.85 }] }), big = humanoidHead({ preset, hair: ['crop', { volume: 1.35 }] });
    expect(zMax(world(big, 'hairCap'))).toBeGreaterThan(zMax(world(flat, 'hairCap')) + 0.005);
  });
  on('longer slick-back hair extends the nape without changing the hairline', (preset) => {
    const cap = (length) => world(humanoidHead({ preset, hair: ['slick-back', { length }] }), 'hairCap');
    const short = cap(1), long = cap(1.44);
    expect(zMin(long)).toBeLessThan(zMin(short) - 0.05);
    const front = (points) => points.filter((p) => p[1] > 0.04);
    expect(front(long)).toEqual(front(short));
  });
  on(`fringe lowers the front hairline but never past the brow; fade raises the side hairline`, (preset, a) => {
    const front = (h) => Math.min(...world(h, 'hairCap').filter((p) => Math.abs(p[0]) < 0.012 && p[1] > a.glabella[1] - 0.01).map((p) => p[2]));
    const up = humanoidHead({ preset, hair: ['crop', { fringe: 0.6 }] }), down = humanoidHead({ preset, hair: ['crop', { fringe: 1.4 }] });
    expect(front(down)).toBeLessThan(front(up) - 0.01);
    expect(front(down)).toBeGreaterThan(a.glabella[2] - 0.004);   // the brow stays clear
    const side = (h) => Math.min(...world(h, 'hairCap').filter((p) => Math.abs(p[0]) > 0.055 && p[1] < 0.02 && p[1] > -0.03).map((p) => p[2]));
    expect(side(humanoidHead({ preset, hair: ['crew', { fade: 1.35 }] }))).toBeGreaterThan(side(humanoidHead({ preset, hair: ['crew', { fade: 0.65 }] })) + 0.02);
  });
  on(`tail widens the ponytail and the bun, tie raises their root; graduation lengthens the angled bob's front; wave moves the hem; braid winds`, (preset, a) => {
    const width = (h) => { const p = world(h, 'hairTail'); return Math.max(...p.map((q) => q[0])) - Math.min(...p.map((q) => q[0])); };
    expect(width(humanoidHead({ preset, hair: ['ponytail', { tail: 1.5 }] }))).toBeGreaterThan(width(humanoidHead({ preset, hair: ['ponytail', { tail: 0.6 }] })) * 1.8);
    expect(width(humanoidHead({ preset, hair: ['bun', { tail: 1.5 }] }))).toBeGreaterThan(width(humanoidHead({ preset, hair: ['bun', { tail: 0.6 }] })) * 1.8);
    expect(zMax(world(humanoidHead({ preset, hair: ['bun', { tie: 1.35 }] }), 'hairTail'))).toBeGreaterThan(zMax(world(humanoidHead({ preset, hair: ['bun', { tie: 0.65 }] }), 'hairTail')) + 0.015);
    const frontHem = (h) => zMin(world(h, 'hairFall').filter((p) => p[1] > 0 && Math.abs(p[0]) > 0.03));   // the strands beside the face
    expect(frontHem(humanoidHead({ preset, hair: ['angled', { graduation: 1.5 }] }))).toBeLessThan(frontHem(humanoidHead({ preset, hair: ['angled', { graduation: 0.6 }] })) - 0.008);
    const hemX = (h) => { const p = world(h, 'hairFall').filter((q) => q[2] < zMin(world(h, 'hairFall')) + 0.03); return Math.max(...p.map((q) => Math.abs(q[0]))); };
    expect(hemX(humanoidHead({ preset, hair: ['wavy', { wave: 1.6 }] }))).not.toBeCloseTo(hemX(humanoidHead({ preset, hair: ['wavy', { wave: 0.4 }] })), 3);
    const braidX = (h) => { const p = world(h, 'hairTail'); return Math.max(...p.map((q) => q[0])) - Math.min(...p.map((q) => q[0])); };
    expect(braidX(humanoidHead({ preset, hair: 'braid' }))).toBeGreaterThan(0.03);
  });
  on(`the part slides the groove across the front; the bun and tail sit behind the occiput`, (preset, a) => {
    // the groove: on the mid ring, the parted slot sits closer to the skull than its mirror; part 1.4 parts on the
    // right (slot 3, the ala column), part 0.6 on the left (slot 15, the bridge column)
    const at = (h, id) => { const m = compileLayered(h); return m.vertices[m.pointIds.indexOf(`hairCap/${id}`)]; };
    const right = humanoidHead({ preset, hair: ['taper', { part: 1.4 }] }), left = humanoidHead({ preset, hair: ['taper', { part: 0.6 }] });
    expect(at(right, 'st3.s3')[2]).toBeLessThan(at(left, 'st3.s3')[2] - 0.003);
    expect(at(left, 'st3.s15')[2]).toBeLessThan(at(right, 'st3.s15')[2] - 0.003);
    expect(JSON.stringify(humanoidHead({ preset, hair: ['taper', { part: 0.6 }] }).parts.hairCap)).not.toBe(JSON.stringify(humanoidHead({ preset, hair: 'taper' }).parts.hairCap));
    for (const style of ['ponytail', 'bun', 'braid']) expect(yMin(world(humanoidHead({ preset, hair: style }), 'hairTail'))).toBeLessThan(yMin(world(humanoidHead({ preset, hair: 'none' }), 'cranium')) - 0.01);
  });
  on(`the locks — lockWidth widens, taper sharpens, bend sweeps, asymmetry 0 is an exact mirror, the bangs stop at the brow`, (preset, a) => {
    // lockWidth: a lock's mid ring is wider across
    expect(ringR(humanoidHead({ preset, hair: ['animeBob', { lockWidth: 1.25 }] }), 'hairLock10', 'st3')).toBeGreaterThan(ringR(humanoidHead({ preset, hair: ['animeBob', { lockWidth: 0.75 }] }), 'hairLock10', 'st3') * 1.4);
    // taper: the ring nearest the tip is thinner on a sharper taper
    expect(ringR(humanoidHead({ preset, hair: ['animeBob', { taper: 1.4 }] }), 'hairLock10', 'st7')).toBeLessThan(ringR(humanoidHead({ preset, hair: ['animeBob', { taper: 0.65 }] }), 'hairLock10', 'st7') * 0.8);
    // asymmetry 0: every left lock is the exact mirror of a right lock (the seven bangs pair 0↔6, 1↔5, 2↔4)
    const sym = humanoidHead({ preset, hair: ['animeShort', { asymmetry: 0 }] }), sm = compileLayered(sym);
    const pts = (name) => sm.pointIds.map((id, i) => (id.startsWith(`${name}/`) ? sm.vertices[i] : null)).filter(Boolean);
    for (const [a, b] of [[0, 6], [1, 5], [2, 4]]) { const A = pts(`hairLock${a}`), B = pts(`hairLock${b}`); expect(A.length).toBe(B.length); const mx = (P) => Math.max(...P.map((p) => Math.abs(p[0]))), mz = (P) => Math.min(...P.map((p) => p[2])); expect(mx(A)).toBeCloseTo(mx(B), 4); expect(mz(A)).toBeCloseTo(mz(B), 4); }
    // asymmetry 1.5 breaks the mirror
    const asy = compileLayered(humanoidHead({ preset, hair: ['animeShort', { asymmetry: 1.5 }] }));
    const zs = (name) => Math.min(...asy.pointIds.map((id, i) => (id.startsWith(`${name}/`) ? asy.vertices[i][2] : Infinity)));
    expect(Math.abs(zs('hairLock1') - zs('hairLock5'))).toBeGreaterThan(0.002);
    // bend: the bang tips sweep out and forward (the outermost right bang's reach in x)
    const tipX = (h) => Math.max(...world(h, 'hairLock6').map((p) => p[0]));
    expect(tipX(humanoidHead({ preset, hair: ['animeShort', { bend: 1.4 }] }))).toBeGreaterThan(tipX(humanoidHead({ preset, hair: ['animeShort', { bend: 0.6 }] })) + 0.003);
    // the bangs never pass the brow, even at the longest fringe
    const bangs = humanoidHead({ preset, hair: ['animeBob', { fringe: 1.4 }] });
    for (let i = 0; i < 7; i++) expect(zMin(world(bangs, `hairLock${i}`))).toBeGreaterThan(a.glabella[2] - 0.001);
    // the short's side locks reach the cheek, the bob's the jaw
    expect(zMin(world(humanoidHead({ preset, hair: 'animeBob' }), 'hairLock10'))).toBeLessThan(zMin(world(humanoidHead({ preset, hair: 'animeShort' }), 'hairLock10')) - 0.03);
  });
  on(`the form — corners keep the parietal corners, sideBulk thins the lower sides, topSlope weights the front, lineup squares the hairline`, (preset, a) => {
    const cornerLift = (h) => { const p = world(h, 'hairCap').filter((q) => Math.abs(q[0]) > 0.045 && q[2] > a.crown[2] - 0.05 && q[2] < a.crown[2] - 0.01); return Math.max(...p.map((q) => Math.abs(q[0]))); };
    expect(cornerLift(humanoidHead({ preset, hair: ['crew', { corners: 1.4 }] }))).toBeGreaterThan(cornerLift(humanoidHead({ preset, hair: ['crew', { corners: 0.6 }] })) + 0.002);
    const sideX = (h) => { const p = world(h, 'hairCap').filter((q) => q[1] < 0.02 && q[1] > -0.03 && q[2] < a.crown[2] - 0.07); return Math.max(...p.map((q) => Math.abs(q[0]))); };
    expect(sideX(humanoidHead({ preset, hair: ['taper', { sideBulk: 1.2 }] }))).toBeGreaterThan(sideX(humanoidHead({ preset, hair: ['taper', { sideBulk: 0.75 }] })) + 0.003);
    // topSlope: the crown ring's front point rises (the slope is strongest at the top)
    const frontTop = (h) => { const m = compileLayered(h); return m.vertices[m.pointIds.indexOf('hairCap/st5.s0')][2]; };
    expect(frontTop(humanoidHead({ preset, hair: ['quiff', { topSlope: 1.4 }] }))).toBeGreaterThan(frontTop(humanoidHead({ preset, hair: ['quiff', { topSlope: 0.6 }] })) + 0.005);
    // lineup: the hairline at the temple corner (the side slot's border point) is drawn up toward the front row
    const temple = (h) => { const m = compileLayered(h); return m.vertices[m.pointIds.indexOf('hairCap/st1.s6')][2]; };
    expect(temple(humanoidHead({ preset, hair: ['crew', { lineup: 1.4 }] }))).toBeGreaterThan(temple(humanoidHead({ preset, hair: ['crew', { lineup: 0 }] })) + 0.01);
    // on a legacy style the form is relative: 1 is the pinned read (the pin test says so); above 1 it acts
    expect(JSON.stringify(humanoidHead({ preset, hair: ['crop', { corners: 1.4 }] }).parts.hairCap)).not.toBe(JSON.stringify(humanoidHead({ preset, hair: 'crop' }).parts.hairCap));
  });
  on(`definition exaggerates each style's signature — the quiff's lift, the crew's flat top, the undercut's shelf, the falls' panels, the crown ridges`, (preset, a) => {
    const top = (h) => zMax(rings(h, 'hairCap'));
    expect(top(humanoidHead({ preset, hair: ['quiff', { definition: 1.5 }] }))).toBeGreaterThan(top(humanoidHead({ preset, hair: ['quiff', { definition: 0.6 }] })) + 0.005);
    expect(top(humanoidHead({ preset, hair: ['undercut', { definition: 1.5 }] }))).toBeGreaterThan(top(humanoidHead({ preset, hair: ['undercut', { definition: 0.6 }] })) + 0.003);
    expect(top(humanoidHead({ preset, hair: ['crew', { definition: 1.5 }] }))).toBeLessThan(top(humanoidHead({ preset, hair: ['crew', { definition: 0.6 }] })));
    // the falls' panels: at the hem, pairs of slots draw together (their spread in x shrinks with definition)
    const hemSpread = (h) => { const p = world(h, 'hairFall'); const z0 = zMin(p) + 0.02; const hem = p.filter((q) => q[2] < z0); return Math.max(...hem.map((q) => q[0])) - Math.min(...hem.map((q) => q[0])); };
    expect(hemSpread(humanoidHead({ preset, hair: ['long', { definition: 1.5 }] }))).not.toBeCloseTo(hemSpread(humanoidHead({ preset, hair: ['long', { definition: 0.6 }] })), 3);
    // gathered styles: the crown ridges rise with definition; a legacy style ignores definition at 1 and moves above it
    expect(JSON.stringify(humanoidHead({ preset, hair: ['ponytail', { definition: 1.5 }] }).parts.hairCap)).not.toBe(JSON.stringify(humanoidHead({ preset, hair: 'ponytail' }).parts.hairCap));
    expect(JSON.stringify(humanoidHead({ preset, hair: ['bob', { part: 1.3 }] }).parts.hairCap)).not.toBe(JSON.stringify(humanoidHead({ preset, hair: 'bob' }).parts.hairCap));
    // a female part: the lobes beside it raise the cap on a parted style, the open front raises the hairline over it
    const capTop = (h) => zMax(rings(h, 'hairCap'));
    expect(capTop(humanoidHead({ preset, hair: ['long', { definition: 1.5 }] }))).toBeGreaterThan(capTop(humanoidHead({ preset, hair: ['long', { definition: 0.6 }] })));
  });
});

describe('the cap covers the skull', () => {
  // rays out from the skull's centre through points inside every skull face above the brow + 3.5 cm: each meets the hair
  // (the cap's bands split on their outward diagonals, so neither half sinks a chord into the skull: the old left temple's
  // "horn"); the swept fringe's hairline (the skull's front row, y > 0.06 at the centre) is skin by design
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // the three legacy caps once each, the head alternating
  for (const [preset, hair] of [['male', 'swept'], ['female', 'bob'], ['male', 'crop']]) {
    it(`${preset} ${hair}: no skull face shows through the cap, left or right`, () => {
      const m = compileLayered(humanoidHead({ preset, hair }));
      const partOf = (fi) => m.provenance[m.faces[fi][0]].part, P = (v) => m.vertices[v];
      const hairTris = m.faces.filter((t, fi) => m.groups[fi] === 'Hair').map((t) => t.map(P));
      const hit = (o, d) => hairTris.some(([a, b, c]) => { const e1 = sub(b, a), e2 = sub(c, a), h = cross(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-12) return false; const f = 1 / det, s = sub(o, a), u = f * dot(s, h); if (u < 0 || u > 1) return false; const q = cross(s, e1), v = f * dot(d, q); return v >= 0 && u + v <= 1 && f * dot(e2, q) > 1e-6; });
      let brow = -Infinity; m.faces.forEach((t, fi) => { if (/^brow/.test(partOf(fi))) for (const v of t) brow = Math.max(brow, P(v)[2]); });
      const skull = []; m.faces.forEach((t, fi) => { if (partOf(fi) === 'cranium' && m.groups[fi] === 'Skin') skull.push(t.map(P)); });
      const pts = skull.flat(), C = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
      const bare = [];
      for (const [a, b, c] of skull) for (let i = 1; i < 6; i++) for (let j = 1; i + j < 6; j++) {
        const u = i / 6, w = j / 6, p = [0, 1, 2].map((k) => a[k] * u + b[k] * w + c[k] * (1 - u - w));
        if (p[2] < brow + 0.035 || (Math.abs(p[0]) < 0.035 && p[1] > 0.06)) continue;
        const d = sub(p, [C[0], C[1], Math.min(p[2], C[2] + 0.02)]), l = Math.hypot(...d);
        if (!hit(p, d.map((x) => x / l))) bare.push(p.map((x) => +x.toFixed(3)));
      }
      expect(bare).toEqual([]);
    });
  }
});

describe('grown: the fall and the tail hang by the spine law (hair-spine.js)', () => {
  const GROWN = ['curtains', 'angled', 'layers', 'long', 'wavy', 'ponytail', 'braid'];
  for (const preset of PRESETS) for (const style of GROWN) for (const spine of ['elastica', { stiffness: 'stiff' }, { stiffness: 'limp', hold: 0.3 }, { wind: { R: 2.5, dir: 30 } }]) {
    it(`${preset} · ${style} · ${JSON.stringify(spine)}: closed, finite, the eyes read, the head unmoved`, () => {
      const bare = humanoidHead({ preset, hair: 'none' }), head = humanoidHead({ preset, hair: [style, { spine }] });
      expect(withoutHair(head)).toEqual(withoutHair(bare)); expect(head.joints).toEqual(bare.joints);
      for (const part of Object.keys(head.parts).filter(isHair)) for (const o of Object.values(head.parts[part].offsets)) expect(o.every(Number.isFinite)).toBe(true);
      expect(closed(head)).toEqual([]);
      const ex = layeredExposure(compileLayered(head), { res: 256 });
      for (const eye of ['eyeR', 'eyeL']) expect(ex.parts[eye].flag).toBe('reads');
      expect(head.hair.spine.law).toBe('elastica');
    });
  }
  it('the same parts and the same triangle count as today: the guides re-place the rings, they add none', () => {
    for (const style of GROWN) {
      const today = humanoidHead({ preset: 'female', hair: style }), grown = humanoidHead({ preset: 'female', hair: [style, { spine: 'elastica' }] });
      expect(Object.keys(grown.parts)).toEqual(Object.keys(today.parts));
      for (const k of Object.keys(today.parts).filter(isHair)) { const n = (p) => Object.keys(p.faces).length; expect(n(today.parts[k])).toBeGreaterThan(0); expect(n(grown.parts[k])).toBe(n(today.parts[k])); }
    }
  });
  it('the cap and every style without a fall or tail are untouched by the word; the advisory names it idle', () => {
    for (const style of ['crop', 'swept', 'bob', 'bun', 'animeBob']) {
      const today = humanoidHead({ preset: 'female', hair: style }), grown = humanoidHead({ preset: 'female', hair: [style, { spine: 'elastica' }] });
      expect(withoutHair({ parts: { ...grown.parts, hairCap: undefined } })).toEqual(withoutHair({ parts: { ...today.parts, hairCap: undefined } }));
      expect(grown.parts.hairCap).toEqual(today.parts.hairCap);
      expect(hairWarnings(resolveHair([style, { spine: 'elastica' }])).join(' ')).toMatch(/hair\.spine has no effect/);
    }
    expect(hairWarnings(resolveHair(['long', { spine: 'elastica' }]))).toEqual([]);
  });
  it('the word is stored only when given, and resolves through the list', () => {
    expect(resolveHair('long').spine).toBeUndefined();
    expect(resolveHair(['long', { spine: 'elastica' }, { length: 1.2 }])).toMatchObject({ style: 'long', length: 1.2, spine: { law: 'elastica' } });
    expect(resolveHair(resolveHair(['long', { spine: { stiffness: 'limp' } }])).spine).toEqual({ law: 'elastica', stiffness: 'limp' });
    expect(validateHair(['long', { spine: { stiffness: 'floppy' } }])[0]).toMatch(/hair\[1\]\.spine\.stiffness/);
  });
  for (const preset of PRESETS) it(`${preset}: wind streams the fall downwind and lifts its hem; a limp tail hangs lower than a stiff one`, () => {
    const still = humanoidHead({ preset, hair: ['long', { spine: 'elastica' }] }), blown = humanoidHead({ preset, hair: ['long', { spine: { wind: { R: 2.5, dir: 0 } } }] });
    expect(yMin(world(blown, 'hairFall'))).toBeLessThan(yMin(world(still, 'hairFall')) - 0.05);
    expect(zMin(world(blown, 'hairFall'))).toBeGreaterThan(zMin(world(still, 'hairFall')) + 0.03);
    const limp = humanoidHead({ preset, hair: ['ponytail', { spine: { stiffness: 'limp' } }] }), stiff = humanoidHead({ preset, hair: ['ponytail', { spine: { stiffness: 'stiff' } }] });
    expect(zMin(world(limp, 'hairTail'))).toBeLessThan(zMin(world(stiff, 'hairTail')) - 0.02);
  });
  it('the hero wears a grown fall: the plan closes and the hair never moves a joint', () => {
    const plain = humanoidPlan({ preset: 'female', hair: 'none' });
    for (const hair of [['long', { spine: 'elastica' }], ['braid', { spine: { wind: { R: 1, dir: 90 } } }]]) {
      const plan = humanoidPlan({ preset: 'female', hair });
      expect(plan.joints).toEqual(plain.joints); expect(closed(expandPlan(plan))).toEqual([]);
    }
  });
  // probes (every fall face's centre and edge midpoints) tested inside the head's skin by ray parity, three rays voting
  const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const crossings = (o, d, tris) => tris.reduce((n, [a, b, c]) => { const e1 = sub3(b, a), e2 = sub3(c, a), h = cross3(d, e2), det = dot3(e1, h); if (Math.abs(det) < 1e-14) return n; const f = 1 / det, s = sub3(o, a), u = f * dot3(s, h); if (u < 0 || u > 1) return n; const q = cross3(s, e1), v = f * dot3(d, q); return v >= 0 && u + v <= 1 && f * dot3(e2, q) > 1e-9 ? n + 1 : n; }, 0);
  const RAYS = [[0.577, 0.5775, 0.577], [-0.31, 0.2, 0.93], [0.83, -0.41, -0.38]];
  const fallInSkin = (head) => {
    const m = compileLayered(head), part = (i) => m.provenance[m.faces[i][0]].part, skins = { cranium: [], jaw: [] };
    m.faces.forEach((f, i) => { if (m.groups[i] === 'Skin' && skins[part(i)]) for (let k = 1; k + 1 < f.length; k++) skins[part(i)].push([f[0], f[k], f[k + 1]].map((v) => m.vertices[v])); });
    let n = 0;
    m.faces.forEach((f, i) => {
      if (part(i) !== 'hairFall' || f.some((v) => /\/(back|tip)$/.test(m.pointIds[v]))) return;   // the loft's closing points sit inside by design
      const V = f.map((v) => m.vertices[v]), probes = [V.reduce((s, p) => s.map((x, k) => x + p[k] / V.length), [0, 0, 0]), ...V.map((p, k) => p.map((x, j) => (x + V[(k + 1) % V.length][j]) / 2))];
      for (const p of probes) for (const tris of Object.values(skins)) if (RAYS.filter((d) => crossings(p, d, tris) % 2 === 1).length >= 2) n++;
    });
    return n;
  };
  // hair frames the face (hair-spine.js keepOut `frame` + `faceGap`, humanoid-hair.js fallGuide's frame comb): the
  // fall's SURFACE (every triangle sampled at its corners, edge midpoints, centre and quarter points; the loft's closing
  // points excepted) keeps 8 mm off the FACE, the skin forward of the ears below the brow and above the chin, where the
  // legacy fall, which has no collider, lies on the cheek. One falling style of each kind: the straight fall, the wave
  const faceOf = (preset) => {
    const m = compileLayered(humanoidHead({ preset, hair: 'none' })), pts = m.pointIds.map((id, i) => (isHair(id) ? null : m.vertices[i])).filter(Boolean);
    const zHi = zMax(pts), zLo = zMin(pts);
    return pts.filter((p) => p[1] > 0.035 && Math.abs(p[0]) > 0.025 && p[2] > zLo + 0.03 && p[2] < zHi - 0.095);
  };
  const fallSurface = (head) => {
    const m = compileLayered(head), out = [];
    for (const f of m.faces) { if (!m.pointIds[f[0]].startsWith('hairFall/') || f.some((v) => /\/(back|tip)$/.test(m.pointIds[v]))) continue;
      const [a, b, c] = [m.vertices[f[0]], m.vertices[f[1]], m.vertices[f[2]]];
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [0.5, 0], [0, 0.5], [0.5, 0.5], [1 / 3, 1 / 3], [0.25, 0.25], [0.5, 0.25], [0.25, 0.5]]) out.push([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * u + (c[i] - a[i]) * v)); }
    return out;
  };
  const nearFace = (head, face) => fallSurface(head).filter((p) => face.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.008)).length;
  for (const preset of PRESETS) it(`${preset}: a grown fall frames the face, 8 mm off the cheek, where the legacy fall lies on it`, () => {
    const face = faceOf(preset);
    for (const style of ['long', 'wavy']) {
      expect(nearFace(humanoidHead({ preset, hair: [style, { spine: 'elastica' }] }), face), `${style} grown`).toBe(0);
      expect(nearFace(humanoidHead({ preset, hair: style }), face), `${style} legacy`).toBeGreaterThan(0);
    }
  });
  for (const preset of PRESETS) it(`${preset}: a grown fall never passes into the skull or the jaw, where today's does`, () => {
    for (const hair of [['wavy', { spine: 'elastica' }], ['long', { spine: { stiffness: 'stiff' } }], ['angled', { spine: 'elastica' }], ['layers', { spine: { wind: { R: 1.5, dir: 90 } } }]]) expect(fallInSkin(humanoidHead({ preset, hair }))).toBe(0);
    expect(fallInSkin(humanoidHead({ preset, hair: 'wavy' }))).toBeGreaterThan(0);   // today's, measured, left as minted
  });
  for (const preset of PRESETS) it(`${preset}: a region cuts its own length and stiffness; a curl winds the tail into a ringlet and waves the fall, closed, off the skin`, () => {
    const even = humanoidHead({ preset, hair: ['long', { spine: 'elastica' }] }), cut = humanoidHead({ preset, hair: ['long', { spine: { regions: { back: { length: 1.4 }, front: { length: 0.6 } } } }] });
    expect(zMin(world(cut, 'hairFall'))).toBeLessThan(zMin(world(even, 'hairFall')) - 0.04);   // the back reaches lower
    for (const hair of [['ponytail', { spine: { curl: { radius: 0.03, turns: 4 } } }], ['long', { spine: { curl: { radius: 0.01, turns: 2, from: 0.3 } } }], ['braid', { spine: { regions: { tail: { curl: { radius: 0.02, turns: 3 } } } } }]]) {
      const h = humanoidHead({ preset, hair });
      expect(closed(h)).toEqual([]);
      for (const o of Object.values(h.parts.hairTail?.offsets ?? h.parts.hairFall.offsets)) expect(o.every(Number.isFinite)).toBe(true);
      if (h.parts.hairFall) expect(fallInSkin(h)).toBe(0);
    }
    const ring = humanoidHead({ preset, hair: ['ponytail', { tail: 0.6 }, { spine: { curl: { radius: 0.03, turns: 4 } } }] }), plain = humanoidHead({ preset, hair: ['ponytail', { tail: 0.6 }, { spine: 'elastica' }] });
    const w = (h) => { const p = world(h, 'hairTail'); return Math.max(...p.map((q) => q[0])) - Math.min(...p.map((q) => q[0])); };
    expect(w(ring)).toBeGreaterThan(w(plain) + 0.03);   // the ringlet's coil is wider than the straight tail
  });
});

