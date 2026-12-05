// The temple fill (realistic laws 23 on her, head-relational.js `temple`): a soft mass from above the brow's outer end up
// and in to the forehead's side, so from 3/4 her far edge climbs from the eye to the forehead in one slope. Vajras only:
// no field is built.

import { describe, expect, it } from 'vitest';

import { corePoints, coreVajras, RELATIONS, RELATION_POLES } from './head-relational.js';

const rel = (extra = {}) => ({ ...RELATIONS, ...RELATION_POLES.female, periorbital: 1, ...extra });
const vajras = (r) => coreVajras(corePoints(r), r);

describe('the temple fill', () => {
  it('absent, it adds nothing: the vajras are as they were', () => {
    expect(JSON.stringify(vajras(rel({ temple: 0 })))).toBe(JSON.stringify(vajras(rel())));
    expect(vajras(rel()).some((v) => v.name.startsWith('templeFill'))).toBe(false);
  });

  it('laid, one each side above the brow\'s outer end, rising to the forehead, mirrored', () => {
    const r = rel({ temple: 1 }), P = corePoints(r), V = vajras(r);
    const L = V.find((v) => v.name === 'templeFillL'), R = V.find((v) => v.name === 'templeFillR');
    expect(L && R).toBeTruthy();
    expect(L.a.z).toBeGreaterThan(P.fzL.z);
    expect(L.b.z).toBeGreaterThan(L.c.z);
    expect(L.c.z).toBeGreaterThan(L.a.z);
    expect(Math.abs(L.b.x)).toBeLessThan(Math.abs(L.a.x));   // tapering in to the forehead's side
    expect(R.a.x).toBeCloseTo(-L.a.x, 12);
    expect(L.group).toBe('soft');
  });

  it('its share scales its radii', () => {
    const one = vajras(rel({ temple: 1 })).find((v) => v.name === 'templeFillR'), half = vajras(rel({ temple: 0.5 })).find((v) => v.name === 'templeFillR');
    one.r.forEach((r, i) => expect(half.r[i]).toBeCloseTo(r / 2, 12));
  });
});
