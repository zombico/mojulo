import { describe, it, expect } from 'vitest';

import { RELATION_POLES, RELATIONS } from './head-relational.js';
import { BROW_SHAPES } from '../epidermis/epidermis.js';
import { composeFace, POLE_19, POLE_22, ROLL_CENTRE_22, noseAxisCentre, FACE_SPREAD, FACE_SHAPES, FACE_FEATURES, FACE_BUCKETS, FACE_PROPORTIONS, FACE_LIMITS, FACE_GROOMS, FACE_NOSE, FACE_HAIRLINE, FACE_HAIR, FACE_GROOM_SEX, FACE_HAIR_MALE, FACE_BEARD, FACE_BEAUTY, FACE_ASYMMETRY, FACE_AGE, HYBRID_TRAITS, LID_FOLD } from './face-compose.js';
import { EYE_SHAPES } from '../epidermis/dermal-looks.js';
import { readDermis } from '../epidermis/dermal-map.js';
import { readScalp } from '../epidermis/dermal-hair.js';
import { readPiercings } from '../epidermis/dermal-jewel.js';

describe('the face composer', () => {
  it('aims: a wanted shape in place of the roll, the rest of the face the seed\'s; an unknown shape refused by name', () => {
    const rolled = composeFace({ sex: 'female', seed: 7 });
    const other = Object.fromEntries(FACE_FEATURES.map((f) => [f, Object.keys(FACE_SHAPES[f]).find((n) => n !== rolled.picks[f])]));
    const aimed = composeFace({ sex: 'female', seed: 7, want: { chin: other.chin } });
    expect(aimed.picks.chin).toBe(other.chin);
    for (const f of FACE_FEATURES.filter((x) => x !== 'chin')) expect(aimed.picks[f], f).toBe(rolled.picks[f]);
    expect(aimed.ancestry).toBe(rolled.ancestry); expect(aimed.dermis.hairline).toBe(rolled.dermis.hairline);
    expect(() => composeFace({ want: { chin: 'square' } })).toThrow(/want.chin is one of/);
    expect(() => composeFace({ want: { jawline: 'soft' } })).toThrow(/want names a feature/);
  });
  it('is deterministic: the same seed composes the same face', () => {
    expect(composeFace({ seed: 7 })).toEqual(composeFace({ seed: 7 }));
  });
  it('composes different faces from different seeds, every one over the pole', () => {
    const faces = Array.from({ length: 24 }, (_, i) => composeFace({ seed: i + 1 }));
    const kinds = new Set(faces.map((f) => JSON.stringify(f.picks)));
    expect(kinds.size).toBeGreaterThan(12);
    for (const f of faces) for (const k of Object.keys(RELATION_POLES.female)) expect(Number.isFinite(f.relations[k])).toBe(true);
  });
  it('takes the shapes nearest its character, and an accent from far off', () => {
    // (each feature's shape nearest a corner of the plane, taken from the table: the composer must favour it there)
    const corner = [1, -1];
    const nearest = (f) => Object.entries(FACE_SHAPES[f]).sort(([, a], [, b]) => Math.hypot(a.at[0] - corner[0], a.at[1] - corner[1]) - Math.hypot(b.at[0] - corner[0], b.at[1] - corner[1]))[0][0];
    const hits = Object.fromEntries(FACE_FEATURES.map((f) => [f, 0]));
    for (let s = 1; s <= 40; s++) { const face = composeFace({ seed: s, character: corner, accent: false }); for (const f of FACE_FEATURES) hits[f] += face.picks[f] === nearest(f) ? 1 : 0; }
    for (const f of FACE_FEATURES) expect(hits[f]).toBeGreaterThan(20);
    const accented = composeFace({ seed: 3, character: corner, accent: 'chin' }), at = FACE_SHAPES.chin[accented.picks.chin].at;
    expect(Math.hypot(at[0] - corner[0], at[1] - corner[1])).toBeGreaterThanOrEqual(1);
  });
  it('rolls its tone and hair from its bucket\'s ancestries, and refuses what it does not know', () => {
    expect(FACE_BUCKETS.western.ancestry).toContain(composeFace({ seed: 2 }).ancestry);
    expect(() => composeFace({ bucket: 'nowhere' })).toThrow(/bucket/);
    expect(() => composeFace({ accent: 'ears' })).toThrow(/accent/);
  });

  it('sets a bucket\'s base before its rolls, and keeps the rolls within it', () => {
    const B = FACE_BUCKETS['east-asian'].base, pole = RELATION_POLES.female;
    for (let seed = 1; seed <= 12; seed++) {
      const f = composeFace({ bucket: 'east-asian', seed });
      // (a relation only the base moves lands on the pole plus the base; one the proportions roll stays within their reach)
      expect(f.relations.forehead).toBeCloseTo(pole.forehead + B.forehead, 9);
      expect(Math.abs(f.relations.cephalic - (pole.cephalic + B.cephalic))).toBeLessThanOrEqual(FACE_PROPORTIONS.cephalic + 1e-9);
      for (const [k, [lo, hi]] of Object.entries(FACE_LIMITS)) { expect(f.relations[k]).toBeGreaterThanOrEqual(lo); expect(f.relations[k]).toBeLessThanOrEqual(hi); }
    }
  });
  it('rolls a lid cover where the bucket has one, and the cover owns the fold', () => {
    const lids = FACE_BUCKETS['east-asian'].lids;
    for (let seed = 1; seed <= 16; seed++) {
      const f = composeFace({ bucket: 'east-asian', seed });
      expect(Object.keys(lids)).toContain(f.picks.lid);
      expect(['deep', 'hooded']).not.toContain(f.picks.eyes);
      for (const ch of LID_FOLD) if (EYE_SHAPES[f.picks.lid][ch] !== undefined) expect(f.eyes[ch]).toBe(EYE_SHAPES[f.picks.lid][ch]);
      expect(composeFace({ bucket: 'western', seed }).picks.lid).toBeUndefined();
    }
  });

  it('rolls the brows\' and the lashes\' weight per face, after its face (a seed keeps its relations)', () => {
    const shares = { brows: [], lashes: [] };
    for (let seed = 1; seed <= 16; seed++) {
      const f = composeFace({ bucket: 'western', seed });
      for (const [g, dials] of Object.entries(FACE_GROOMS)) for (const [k, [lo, hi]] of Object.entries(dials)) {
        const share = f.proportions[`${g}.${k}`];
        expect(share).toBeGreaterThanOrEqual(lo - 0.01); expect(share).toBeLessThanOrEqual(hi + 0.01);
        expect(Number.isFinite(f.epidermis.hair[g][k])).toBe(true);
        shares[g].push(share);
      }
    }
    for (const g of Object.keys(shares)) expect(new Set(shares[g]).size).toBeGreaterThan(8);
  });

  it('rolls the nose\'s axis per face, each bucket leaning its own way and reaching both ends', () => {
    // (the bucket's reach, at the full variety: beauty draws it toward the mean)
    const rolls = (bucket) => Array.from({ length: 60 }, (_, i) => composeFace({ bucket, seed: i + 1, beauty: 0 }).proportions.nose);
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const west = rolls('western'), asia = rolls('east-asian');
    expect(mean(asia)).toBeLessThan(mean(west) - 0.3);
    for (const r of [west, asia]) { expect(Math.min(...r)).toBeLessThan(0); expect(Math.max(...r)).toBeGreaterThan(0); }
    // (the ends move the nose the way they name: shorter and less projected, or longer and more)
    const short = composeFace({ seed: 5, nose: -1 }).relations, long = composeFace({ seed: 5, nose: 1 }).relations;
    expect(short.noseProjection).toBeLessThan(long.noseProjection);
    expect(short.nasionDrop).toBeGreaterThan(long.nasionDrop);
    expect(Math.sign(FACE_NOSE.short.noseSize)).toBe(-1);
  });

  it('composes every bucket inside the head\'s working range, a blend as one of its buckets\' own faces', () => {
    for (const bucket of Object.keys(FACE_BUCKETS)) for (let seed = 1; seed <= 6; seed++) {
      const f = composeFace({ bucket, seed });
      for (const [k, [lo, hi]] of Object.entries(FACE_LIMITS)) { expect(f.relations[k]).toBeGreaterThanOrEqual(lo); expect(f.relations[k]).toBeLessThanOrEqual(hi); }
      if (FACE_BUCKETS[bucket].blend) {
        expect(Object.keys(FACE_BUCKETS[bucket].blend)).toContain(f.bucket);
        const { blend: _b, ...own } = f;
        expect(own).toEqual(composeFace({ bucket: f.bucket, seed }));
      }
    }
  });
  it('lets a lid roll name the rig\'s own lid, which lays no cover', () => {
    const plain = Array.from({ length: 30 }, (_, i) => composeFace({ bucket: 'african', seed: i + 1 })).filter((f) => f.picks.lid === 'none');
    expect(plain.length).toBeGreaterThan(10);
    for (const f of plain) for (const ch of LID_FOLD) expect(f.eyes[ch] === undefined || FACE_SHAPES.eyes[f.picks.eyes].eyes?.[ch] !== undefined).toBe(true);
  });

  it('mixes: each face one of its buckets, or that one with a share of a second, the bases between theirs', () => {
    const M = FACE_BUCKETS.equatorial.mix, faces = Array.from({ length: 40 }, (_, i) => composeFace({ bucket: 'equatorial', seed: i + 1 }));
    const pairs = faces.filter((f) => f.mixed.with);
    expect(pairs.length).toBeGreaterThan(10); expect(pairs.length).toBeLessThan(30);
    for (const f of faces) {
      expect(Object.keys(M.buckets)).toContain(f.mixed.of);
      if (!f.mixed.with) continue;
      expect(f.mixed.with).not.toBe(f.mixed.of);
      expect(f.mixed.share).toBeGreaterThanOrEqual(M.share[0]); expect(f.mixed.share).toBeLessThanOrEqual(M.share[1]);
      // (the forehead: a base's own, rolled by nothing else — between the two bases', at the share)
      const a = FACE_BUCKETS[f.mixed.of].base.forehead ?? 0, c = FACE_BUCKETS[f.mixed.with].base.forehead ?? 0, pole = RELATION_POLES.female.forehead;
      expect(f.relations.forehead).toBeCloseTo(pole + a + (c - a) * f.mixed.share, 2);
    }
  });

  it('holds a bucket\'s tones to its intent, within its ancestries', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const f = composeFace({ bucket: 'equatorial', seed }), [lo, hi] = FACE_BUCKETS.equatorial.tones;
      expect(f.dermis.tone).toBeGreaterThanOrEqual(lo); expect(f.dermis.tone).toBeLessThanOrEqual(hi);
      expect(composeFace({ bucket: 'western', seed }).dermis.tone).toBeUndefined();
    }
  });

  it('rolls the hairline per face, a dermis the map reads, and the hair\'s loss by sex and by the bucket\'s prevalence', () => {
    const lossOf = (bucket, sex) => Array.from({ length: 200 }, (_, i) => composeFace({ bucket, sex, seed: i + 1 }).dermis.bald ?? 0);
    for (let seed = 1; seed <= 12; seed++) {
      const f = composeFace({ seed }), D = f.dermis;
      expect(() => readDermis({ from: 'female', ...D })).not.toThrow();
      expect(D.hairline).toBeGreaterThanOrEqual(FACE_HAIRLINE.hairline.female[0]); expect(D.hairline).toBeLessThanOrEqual(FACE_HAIRLINE.hairline.female[1]);
      // (the peak's hint; a streak's rides a scalp hint of its own)
      expect(!!f.scalp && Object.keys(f.scalp).some((k) => k !== 'streaks')).toBe(D.peak !== undefined);
    }
    const share = (a) => a.filter((b) => b > 0).length / a.length;
    expect(share(lossOf('western', 'male'))).toBeGreaterThan(0.3);
    expect(share(lossOf('western', 'female'))).toBeLessThan(0.15);
    expect(share(lossOf('east-asian', 'male'))).toBeLessThan(share(lossOf('western', 'male')));
    // (an open dial: set it, and the face keeps everything else)
    const a = composeFace({ sex: 'male', seed: 4 }), b = composeFace({ sex: 'male', seed: 4, bald: 0.8 });
    expect(b.dermis.bald).toBe(0.8); expect(b.relations).toEqual(a.relations);
  });

  it('rolls a man about his pole: the hairline lower, the peak more often and without the women\'s groom, the brows heavier', () => {
    let peaks = 0, wb = 0, mb = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const m = composeFace({ sex: 'male', seed }), w = composeFace({ sex: 'female', seed });
      expect(m.dermis.hairline).toBeGreaterThanOrEqual(FACE_HAIRLINE.hairline.male[0]); expect(m.dermis.hairline).toBeLessThanOrEqual(FACE_HAIRLINE.hairline.male[1]);
      expect(m.scalp?.moves ?? []).not.toContain('framed-layers');
      if (m.dermis.peak !== undefined) peaks++;
      expect(m.epidermis.hair.brows.thickness).toBeCloseTo(BROW_SHAPES[m.epidermis.hair.brows.shape].thickness * m.proportions['brows.thickness'] * FACE_GROOM_SEX.male.brows.thickness, 1);   // (the share is read to the hundredth)
      wb += w.epidermis.hair.brows.thickness; mb += m.epidermis.hair.brows.thickness;
    }
    expect(peaks).toBeGreaterThan(12); expect(mb).toBeGreaterThan(wb * 1.3);
  });

  it('gives a man his cut and his facial hair by his bucket, a dermis and a groom the maps read; a woman neither', () => {
    const men = (bucket) => Array.from({ length: 40 }, (_, i) => composeFace({ sex: 'male', bucket, seed: i + 1 }));
    for (const f of men('western')) {
      expect(() => readDermis({ from: 'male', ...f.dermis })).not.toThrow();
      if (f.scalp) expect(() => readScalp({ ...f.scalp })).not.toThrow();
      expect(Object.keys(FACE_BEARD.styles)).toContain(f.picks.beard);
      expect(f.dermis.beardStyle === undefined).toBe(f.picks.beard === 'clean');
    }
    // (every pool's cut is a groom the hair reads)
    for (const P of Object.values(FACE_HAIR_MALE)) for (const cuts of Object.values(P)) for (const c of cuts) expect(() => readScalp(c)).not.toThrow();
    // (a man's cut from his culture's barbers: East Asia's two-block among them, never a western man's)
    expect(men('north-asian').some((f) => f.scalp?.style === 'two-block')).toBe(true);
    expect(men('western').some((f) => f.scalp?.style === 'two-block')).toBe(false);
    // (East Asian beards sparser and more often shaven than the West's)
    const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
    expect(mean(men('north-asian').map((f) => f.dermis.beard))).toBeLessThan(mean(men('western').map((f) => f.dermis.beard)));
    expect(men('north-asian').filter((f) => f.picks.beard === 'clean').length).toBeGreaterThan(men('levantine').filter((f) => f.picks.beard === 'clean').length);
    // (the plucked shapes rarer on a man)
    const thin = (sex) => Array.from({ length: 120 }, (_, i) => composeFace({ sex, seed: i + 1 }).picks.brows).filter((b) => b === 'thin' || b === 'arched').length;
    expect(thin('male')).toBeLessThan(thin('female'));
    const w = composeFace({ sex: 'female', seed: 3 });
    expect(w.dermis.beardStyle).toBeUndefined(); expect(w.picks.beard).toBeUndefined();
  });

  it('cuts the hair from its bucket\'s pool for the rolled texture, a groom the hair reads', () => {
    let cuts = 0;
    for (const bucket of ['mena', 'south-asian', 'latin', 'african']) for (let seed = 1; seed <= 16; seed++) {
      const f = composeFace({ bucket, seed });
      if (!f.scalp?.style) continue;
      cuts++;
      expect(() => readScalp(f.scalp)).not.toThrow();
      const B = FACE_BUCKETS[f.mixed?.of ?? f.bucket], pools = Object.values(FACE_HAIR[B.hair]).flat().map((c) => c.style);
      expect(pools).toContain(f.scalp.style);
    }
    expect(cuts).toBeGreaterThan(20);
    // (a woman of the Levant or the Maghreb never draws the big round afro)
    for (let seed = 1; seed <= 40; seed++) expect(composeFace({ bucket: 'mena', seed }).scalp?.style).not.toBe('afro');
  });

  it('composes a hybrid trait by trait: each group from one parent or blended, the face naming its sources', () => {
    const groups = Object.keys(HYBRID_TRAITS), seen = new Set();
    for (let seed = 1; seed <= 30; seed++) {
      const f = composeFace({ bucket: 'mixed', seed }), H = f.hybrid;
      expect(H.of).not.toBe(H.with);
      expect(Object.keys(H.traits).sort()).toEqual([...groups].sort());
      for (const [g, src] of Object.entries(H.traits)) {
        expect([H.of, H.with].includes(src) || src.startsWith('blend')).toBe(true);
        seen.add(src.startsWith('blend') ? 'blend' : src === H.of ? 'of' : 'with');
        // (a group inherited whole carries that parent's base: the forehead, which only a base moves)
        if (g === 'skull' && !src.startsWith('blend')) expect(f.relations.forehead).toBeCloseTo(RELATION_POLES.female.forehead + (FACE_BUCKETS[src].base?.forehead ?? 0), 9);
      }
      for (const [k, [lo, hi]] of Object.entries(FACE_LIMITS)) { expect(f.relations[k]).toBeGreaterThanOrEqual(lo); expect(f.relations[k]).toBeLessThanOrEqual(hi); }
    }
    expect([...seen].sort()).toEqual(['blend', 'of', 'with']);
    // (named parents make any face a hybrid of them; a parent must be a base bucket)
    const f = composeFace({ parents: { western: 1, 'north-asian': 1 }, seed: 2 });
    expect(['western', 'north-asian']).toContain(f.hybrid.of);
    expect(() => composeFace({ parents: { western: 1, asian: 1 } })).toThrow(/base buckets/);
  });
});

describe('beauty, asymmetry and the skin\'s marks', () => {
  const spread = (beauty, key) => { const xs = Array.from({ length: 60 }, (_, i) => composeFace({ seed: i + 1, beauty }).relations[key]); const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / xs.length); };
  it('draws the faces toward the population\'s mean as the beauty rises, the asymmetry slight but never none', () => {
    expect(spread(1, 'headLength')).toBeLessThan(spread(0, 'headLength'));
    expect(spread(1, 'asymJaw')).toBeLessThan(spread(0, 'asymJaw'));
    for (let seed = 1; seed <= 10; seed++) { const f = composeFace({ seed }); expect(Object.keys(FACE_ASYMMETRY).some((k) => f.relations[k] !== 0)).toBe(true); }
    expect(() => composeFace({ beauty: 2 })).toThrow(/beauty/);
  });
  it('rolls marks a dermis reads: moles on most faces, now and then a beauty mark or a birthmark', () => {
    const fs = Array.from({ length: 80 }, (_, i) => composeFace({ seed: i + 1 }));
    for (const f of fs) expect(() => readDermis({ from: 'female', ...f.dermis })).not.toThrow();
    expect(fs.filter((f) => f.dermis.marks?.some((m) => m.kind === 'mole')).length).toBeGreaterThan(30);
    expect(fs.some((f) => f.dermis.marks?.some((m) => m.kind === 'beauty'))).toBe(true);
  });
  it('rolls adornments last: pierced lobes on most women and few men, now and then streaks, each a list the readers take', () => {
    const W = Array.from({ length: 80 }, (_, i) => composeFace({ sex: 'female', seed: i + 1 })), Mn = Array.from({ length: 80 }, (_, i) => composeFace({ sex: 'male', seed: i + 1 }));
    const lobes = (fs) => fs.filter((f) => f.piercings?.some((p) => p.site === 'lobe')).length;
    expect(lobes(W)).toBeGreaterThan(40); expect(lobes(Mn)).toBeLessThan(25);
    for (const f of [...W, ...Mn]) { expect(() => readPiercings(f.piercings)).not.toThrow(); if (f.scalp?.style) expect(() => readScalp(f.scalp)).not.toThrow(); }
    const S = Array.from({ length: 200 }, (_, i) => composeFace({ sex: 'female', bucket: 'dravidian', seed: i + 1 }));
    expect(S.filter((f) => f.scalp?.streaks).length).toBeGreaterThan(5);
    expect(S.filter((f) => f.piercings?.some((p) => p.site === 'nostril')).length).toBeGreaterThan(40);
  });
});

describe('the years on the same roll', () => {
  it('is the roll at the prime, and keeps the person\'s styling at every age', () => {
    for (const sex of ['female', 'male']) {
      expect(composeFace({ sex, seed: 5, age: FACE_AGE.prime })).toEqual(composeFace({ sex, seed: 5 }));
      const prime = composeFace({ sex, seed: 5 });
      for (const age of [16, 45, 85]) {
        const f = composeFace({ sex, seed: 5, age });
        expect(f.scalp).toEqual(prime.scalp); expect(f.piercings).toEqual(prime.piercings); expect(f.dermis.marks).toEqual(prime.dermis.marks);
        expect(f.dermis.beardStyle).toEqual(prime.dermis.beardStyle); expect(f.eyes).toEqual(prime.eyes);
        expect(Object.values(f.relations).every(Number.isFinite)).toBe(true);
        expect(() => readDermis({ from: sex, ...f.dermis })).not.toThrow();
      }
    }
    expect(() => composeFace({ age: 12 })).toThrow(/age/);
  });
  it('descends the tissue, lines the skin and greys the hair as the years rise, and rounds the face below the prime', () => {
    const at = (age) => composeFace({ sex: 'male', seed: 9, age });
    const [y, p, m, o] = [at(16), at(28), at(50), at(78)].map((f) => ({ ...f, relations: { ...RELATIONS, ...f.relations } }));
    expect(o.relations.jowl).toBeGreaterThan(m.relations.jowl); expect(m.relations.jowl).toBeGreaterThan(p.relations.jowl);
    expect(o.relations.cheeks).toBeLessThan(m.relations.cheeks); expect(y.relations.cheeks).toBeGreaterThan(p.relations.cheeks);
    expect(o.relations.lipFullness).toBeLessThan(p.relations.lipFullness); expect(y.relations.brow).toBeLessThan(p.relations.brow);
    expect(o.dermis.lines).toBeGreaterThan(m.dermis.lines); expect(y.dermis.lines).toBe(0);
    expect(o.dermis.grey).toBeGreaterThan(m.dermis.grey ?? 0); expect(y.dermis.grey).toBeUndefined();
    expect(o.dermis.age).toBeGreaterThan(m.dermis.age); expect(y.dermis.age).toBeLessThan(m.dermis.age);
    expect(o.dermis.temples).toBeGreaterThan(y.dermis.temples);
  });
});

describe('the female base\'s pole (realistic laws 22, POLE_22)', () => {
  it('a woman\'s face rolled under laws 22 is rolled over it, every key of it carried; under laws 21 as it was', () => {
    const at = (laws) => composeFace({ sex: 'female', seed: 3, laws });
    const now = at(22), was = at(21);
    expect(now.relations.midfaceFlat).toBe(POLE_22.female.midfaceFlat); expect(was.relations).not.toHaveProperty('midfaceFlat');
    for (const k of Object.keys({ ...POLE_19.female, ...POLE_22.female })) expect(now.relations, k).toHaveProperty(k);
    // (a key no shape moves keeps its pole's value)
    const still = Object.keys(POLE_22.female).filter((k) => now.relations[k] === POLE_22.female[k]);
    expect(still.length).toBeGreaterThan(0);
    // (a man's base is his pole as it was; his rolls are centred on it, below)
    expect(POLE_22.male).toEqual({});
  });
});

describe('the rolls centred (realistic laws 22, ROLL_CENTRE_22)', () => {
  it('a rolled face is measured from its sex\'s mean: the same dice, its shapes and its nose axis less their pooled mean', () => {
    // (a man's pole is the same under 21 and 22, so the two faces differ by the centre alone)
    const beauty = 0.75, seed = 11, bucket = Object.keys(FACE_BUCKETS).find((b) => FACE_BUCKETS[b].ancestry && FACE_BUCKETS[b].nose);
    const was = composeFace({ sex: 'male', bucket, seed, beauty, laws: 21 }), now = composeFace({ sex: 'male', bucket, seed, beauty, laws: 22 });
    expect(now.picks).toEqual(was.picks); expect(now.proportions).toEqual(was.proportions);
    const ks = ((FACE_SPREAD[0] + FACE_SPREAD[1]) / 2) * (1 - FACE_BEAUTY.shapes * beauty);
    const nose = noseAxisCentre(FACE_BUCKETS[bucket].nose.spread * (1 - FACE_BEAUTY.proportions * beauty)), want = {};
    for (const [k, v] of Object.entries(ROLL_CENTRE_22.male)) want[k] = (want[k] || 0) - v * ks;
    for (const [k, v] of Object.entries(nose)) want[k] = (want[k] || 0) - v;
    // (a key no roll moved is absent under 21: the pole's)
    const pole = { ...RELATIONS, ...RELATION_POLES.male }, w = (k) => was.relations[k] ?? pole[k];
    for (const [k, dv] of Object.entries(want)) {
      const lim = FACE_LIMITS[k], v = w(k) + dv;
      if (lim && (v <= lim[0] || v >= lim[1] || w(k) <= lim[0] || w(k) >= lim[1])) continue;
      expect(now.relations[k] - w(k), k).toBeCloseTo(dv, 9);
    }
    // (every centred key is a relation the head reads)
    for (const k of Object.keys(want)) expect(typeof RELATIONS[k], k).toBe('number');
  });
  it('the nose axis\'s centre is half its two sides at the mean |n| of two dice (spread / 3)', () => {
    const c = noseAxisCentre(0.6);
    expect(c.noseSize).toBeCloseTo(((FACE_NOSE.short.noseSize || 0) + (FACE_NOSE.long.noseSize || 0)) / 2 * 0.2, 12);
    expect(noseAxisCentre(0).dorsum).toBe(0);
  });
  it('under laws 21 nothing is centred', () => {
    const a = composeFace({ sex: 'female', seed: 5, laws: 21 }), b = composeFace({ sex: 'female', seed: 5, laws: 19 });
    expect(a.relations).toEqual(b.relations);
  });
});

describe('laws 28, mouth span', () => {
  for (const sex of ['female', 'male']) it(`eases wide ${sex} rolls without changing other relations`, () => {
    const roll = (laws, bucket) => composeFace({ sex, bucket, seed: 4, laws }).relations;
    const old = roll(27, 'african'), next = roll(28, 'african');
    expect(next.mouthWidth).toBeLessThan(old.mouthWidth);
    expect(next.mouthWidth).toBeGreaterThan(old.mouthWidth * 0.7);
    expect({ ...next, mouthWidth: old.mouthWidth }).toEqual(old);
    expect(roll(28, 'western')).toEqual(roll(27, 'western'));
  });
});
