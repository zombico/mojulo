import { describe, expect, it } from 'vitest';
import { wickInk } from './capillary.js';
import { paperField } from './parchment.js';
import { settleInk } from './ink.js';

const ink = { load: .85, binder: .18, exposure: .45 };
const sheet = { w: 5, h: 3, capacity: new Float32Array(15).fill(.5), damage: new Float32Array(15) };
const point = new Float32Array(15);
point[7] = 1;

describe('wet pigment on a registered plate', () => {
  it('transfers symmetrically on uniform paper without row wrapping or mass loss', () => {
    const { mass, total, initial } = wickInk(sheet, point, ink, { wetness: 1, steps: 128 });
    expect(total).toBeCloseTo(initial, 12);
    expect(Math.min(...mass)).toBeGreaterThanOrEqual(0);
    expect(mass[6]).toBeCloseTo(mass[8], 12);
    expect(mass[2]).toBeCloseTo(mass[12], 12);
    const edge = new Float32Array(15);
    edge[4] = 1;
    expect(wickInk(sheet, edge, ink, { steps: 1 }).mass[5]).toBe(0);
  });

  it('keeps dry, fully bound and sealed strokes in place', () => {
    expect(wickInk(sheet, point, ink, { wetness: 0 }).outside).toBe(0);
    expect(wickInk(sheet, point, { ...ink, binder: 1 }).outside).toBe(0);
    expect(wickInk({ ...sheet, capacity: new Float32Array(15) }, point, ink).outside).toBe(0);
    const { mass } = wickInk(sheet, point, ink, { steps: 0 });
    const { opacity } = settleInk(sheet, ink, mass);
    expect(opacity[6]).toBe(0);
    expect(opacity[7]).toBe(settleInk(sheet, ink).opacity[7]);
  });

  it('favours the fibre axis, loses direction under the matched control', () => {
    const grain = { ...sheet, alongX: new Float32Array(15).fill(1) };
    const wet = wickInk(grain, point, ink, { steps: 1 });
    const control = wickInk(grain, point, ink, { steps: 1, uniform: true });
    expect(wet.mass[6]).toBeGreaterThan(wet.mass[2]);
    expect(control.mass[6]).toBe(control.mass[2]);
    expect(wet.total).toBeCloseTo(control.total, 12);
  });

  it('records the existing fibres without changing the visible sheet', () => {
    const paper = { seed: 38, wear: .8 };
    const base = paperField(paper), grain = paperField(paper, { fibres: true });
    expect(base.url === grain.url).toBe(true);
    expect(grain.alongX.some((x, i) => x > grain.alongY[i])).toBe(true);
    expect(grain.alongY.some((y, i) => y > grain.alongX[i])).toBe(true);
  });

  it('rejects mismatched or invalid plates and unbounded runs', () => {
    expect(() => wickInk(sheet, [], ink)).toThrow(/sample/);
    expect(() => wickInk(sheet, point.map(() => -1), ink)).toThrow(/coverage/);
    expect(() => wickInk(sheet, point, ink, { steps: 129 })).toThrow(/steps/);
  });
});
