import { describe, it, expect } from 'vitest';

import { composeFace, ROLL_CENTRE_22, FACE_BUCKETS, FACE_SHAPES, FACE_FEATURES, POLE_19, POLE_22 } from './face-compose.js';
import { RELATIONS, RELATION_POLES } from './head-relational.js';

// the base buckets (those with an ancestry): the pool the rolls are centred over
const BUCKETS = Object.keys(FACE_BUCKETS).filter((b) => FACE_BUCKETS[b].ancestry);
const N = 1500;

describe('the rolls centred, held to the sampler (realistic laws 22)', () => {
  for (const sex of ['male', 'female']) {
    it(`${sex}: ROLL_CENTRE_22 is the shapes' mean pull as the picks fall, pooled over the base buckets`, () => {
      const sum = {}; let n = 0;
      for (const bucket of BUCKETS) for (let seed = 1; seed <= N; seed++) {
        const C = composeFace({ sex, bucket, seed, laws: 22 }); n++;
        for (const f of FACE_FEATURES) for (const [k, v] of Object.entries(FACE_SHAPES[f][C.picks[f]].rel || {})) sum[k] = (sum[k] ?? 0) + v;
      }
      for (const k of new Set([...Object.keys(sum), ...Object.keys(ROLL_CENTRE_22[sex])])) expect((sum[k] ?? 0) / n - (ROLL_CENTRE_22[sex][k] ?? 0), k).toBeCloseTo(0, 2);
    });
    it(`${sex}: the rolled faces average the base, but for the buckets' own offsets and nose means`, () => {
      const base = { ...RELATIONS, ...RELATION_POLES[sex], ...POLE_19[sex], ...POLE_22[sex] }, sum = {}, axis = new Set(['noseSize', 'dorsum', 'nasalIndex', 'noseProjection', 'nasionDrop', 'radix', 'noseFat', 'nasionDepth']); let n = 0;
      for (const bucket of BUCKETS) for (let seed = 1; seed <= N / 3; seed++) {
        const C = composeFace({ sex, bucket, seed, beauty: 0.75, laws: 22, nose: 0 }), own = FACE_BUCKETS[bucket].base || {}; n++;
        for (const [k, v] of Object.entries(C.relations)) if (typeof v === 'number' && typeof base[k] === 'number') sum[k] = (sum[k] ?? 0) + v - base[k] - (own[k] || 0);
      }
      // (the nose axis's keys aside: held at 0 here its centre is the only pull on them, and a bucket's nose mean is its own)
      for (const [k, v] of Object.entries(sum)) if (!axis.has(k)) expect(v / n, k).toBeCloseTo(0, 2);
    });
  }
});
