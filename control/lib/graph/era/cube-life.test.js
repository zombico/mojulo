import { describe, it, expect } from 'vitest';
import { framePassScript } from '../scene/channels/frame-pass.js';
import { readGeocube, geocubeCalmOf, CALM } from './geocube.js';
import { CUBE_AIR, readCubeAir, solveCubeAir, cubeMotesInput } from './cube-air.js';

const M = (cube, show = 'path') => ({ kind: 'geocube', cube, show });

describe('the calm: the near softened by the frame pass', () => {
  it('adds nothing to a page that does not ask, byte for byte', () => {
    expect(framePassScript({})).toBe('');
    expect(framePassScript({ soften: 1.5 })).toBe(framePassScript({ soften: 1.5, near: null }));
    expect(framePassScript({ soften: 1.5 })).not.toMatch(/uNear/);
  });

  it('draws the near alone, or beside the far and the bloom, in one pass', () => {
    const alone = framePassScript({ near: { px: 4, reach: 20 } });
    expect(alone).toMatch(/the near calmed/);
    expect(alone).toMatch(/uNearR/);
    const both = framePassScript({ soften: 1.5, near: { px: 4, reach: 20 }, bloom: { levels: 4, strength: 0.6, radius: 1 } });
    expect(both).toMatch(/past the crust, the near calmed, the bloom/);
  });

  it('is the cube\'s word, its outside\'s pages\' alone', () => {
    expect(geocubeCalmOf(M('toy-hill'))).toBeNull();
    expect(geocubeCalmOf(M({ from: 'toy-hill', calm: true }))).toEqual({ px: CALM.near, reach: CALM.reach });
    expect(geocubeCalmOf(M({ from: 'toy-hill', calm: { near: 2, reach: 8 } }))).toEqual({ px: 2, reach: 8 });
    expect(geocubeCalmOf(M({ from: 'toy-hill', calm: true }, 'room'))).toBeNull();
    expect(() => readGeocube({ from: 'toy-hill', calm: { near: 9 } })).toThrow(/calm\.near/);
    expect(() => readGeocube({ from: 'toy-hill', calm: { reach: 0 } })).toThrow(/calm\.reach/);
    expect(() => readGeocube({ from: 'toy-hill', calm: { blur: 1 } })).toThrow(/not a setting/);
  });
});

describe('the motes: the air seen to be there', () => {
  it('are nothing unless the cube\'s air names them', () => {
    expect(solveCubeAir(readGeocube({ from: 'toy-hill', light: { air: true } })).motes).toBeUndefined();
    const S = solveCubeAir(readGeocube({ from: 'toy-hill', light: { air: { motes: true } } }));
    expect(S.motes).toMatchObject({ count: CUBE_AIR.motes.count, size: CUBE_AIR.motes.size, radius: CUBE_AIR.radius });
    expect(S.motes.colour).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('hang in one box over the play round the spawn, every mote in the sun', () => {
    const I = cubeMotesInput({ count: 100, size: 0.1, radius: 40, colour: '#fff0d0' }, { at: [10, 20, 2] });
    const [x0, y0, z0, x1, y1, z1] = I.boxes[0];
    expect([x0, x1, y0, y1]).toEqual([-30, 50, -20, 60]);
    expect(z0).toBeGreaterThan(2);
    expect(z1).toBeGreaterThan(z0);
    expect(I.lights[0][3]).toBeGreaterThanOrEqual(Math.hypot(40, 40, z1 - z0));
    expect(I.count).toBe(100);
  });

  it('teaches their words', () => {
    expect(() => readCubeAir({ motes: { count: 1 } })).toThrow(/motes\.count/);
    expect(() => readCubeAir({ motes: { size: 2 } })).toThrow(/motes\.size/);
    expect(() => readCubeAir({ motes: { colour: 'gold' } })).toThrow(/motes\.colour/);
    expect(() => readCubeAir({ motes: { swirl: 1 } })).toThrow(/not a setting/);
  });
});
