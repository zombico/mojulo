import { describe, expect, it } from 'vitest';
import { hipContact } from './hip-contact.js';
import { hipRoot } from './hip-rotor.js';

describe('abdominal and thigh contact study', () => {
  const rad = Math.PI / 180, hip = [0.087, 0.05, 0.89], span = 0.18;
  const abdomen = [0.084, 0.11, 0.97], thigh = [0.087, 0.12, 0.81];
  const deep = hipContact(hip, span, 88 * rad, 44 * rad, 88 * rad);
  const mirror = ([x,y,z]) => [-x,y,z];
  it('keeps the prior correction during an open bend', () => {
    const f = hipContact(hip, span, 50 * rad, 20 * rad, 50 * rad);
    for (const p of [abdomen, thigh]) expect(f(p,p)).toEqual(hipRoot(p,p,hip,span,50 * rad));
  });
  it('moves the lower abdomen forward and down as the thigh approaches', () => {
    const [x,y,z] = deep(abdomen, abdomen);
    expect(x).toBeGreaterThan(abdomen[0]);
    expect(y).toBeGreaterThan(abdomen[1]);
    expect(z).toBeLessThan(abdomen[2]);
    expect(deep(thigh, thigh)[1]).toBeLessThan(hipRoot(thigh, thigh, hip, span, 88 * rad)[1]);
  });
  it('preserves posterior depth, chest and knee', () => {
    for (const p of [[0.08,-0.07,0.88], [0.07,0.11,1.2], [0.08,0.1,0.48]]) {
      expect(deep(p,p).slice(1)).toEqual(p.slice(1));
    }
  });
  it('scales and mirrors the response', () => {
    const twice = p => p.map(v => 2 * v);
    const big = hipContact(twice(hip), span * 2, 88 * rad, 44 * rad, 88 * rad);
    for (const p of [abdomen, thigh]) {
      expect(deep(mirror(p), mirror(p))).toEqual(mirror(deep(p,p)));
      expect(big(twice(p),twice(p))).toEqual(twice(deep(p,p)));
    }
  });
});
