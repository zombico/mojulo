import { describe, expect, it } from 'vitest';
import { lowerPuddles, readPuddles } from './puddles.js';
import { prepareWetRoad, wetRoadScript } from './wet-road.js';

const quad = (x, y, X, Y, z = 0) => [[x,y,z],[X,y,z],[X,Y,z],[x,Y,z]];
const f = (group, ...coords) => ({ group, corners: quad(...coords) });
const area = quads => quads.reduce((n, [a,b,c]) => n + ((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2, 0);
const patch = (at, ...size) => ({ at, size });

describe('recipe puddles', () => {
  it('retains dry and inherited paths and supports an explicit empty authored set', () => {
    const old = { quads: [quad(0,0,10,10)] };
    expect(lowerPuddles(undefined, { wetRoad: old })).toBe(old);
    expect(lowerPuddles(undefined, {})).toBeUndefined();
    expect(lowerPuddles({ patches: {} }, { wetRoad: old })).toBeNull();
  });

  it('clips exact road boundaries, ignores a duplicate strip, and never bridges a higher step', () => {
    const flat = f('city:road', 0, 0, 12, 3);
    const spec = { patches: { lamp:patch([2,1],4,4) } };
    const P = { faces: [flat,flat,f('city:walk',3,0,6,3,.15),f('city:ground',0,3,12,5)] };
    const w = lowerPuddles(spec, P);
    expect(w.quads.length).toBeGreaterThan(0);
    expect(w.quads.flat().every(([x,y,z]) => x <= 3+1e-8 && y >= 0 && y <= 3 && z === 0)).toBe(true);
    expect(area(w.quads)).toBeCloseTo(area(lowerPuddles(spec, { faces: P.faces.slice(1) }).quads), 6);
    expect(prepareWetRoad(w).planes).toHaveLength(1);
    expect(prepareWetRoad(w).reflect).toBe(true);
  });

  it('moves only a named footprint; sky fallback reuses that exact mesh', () => {
    const P = { wetRoad: { quads: [quad(-2,0,2,36)] } };
    const patches = { first:patch([0,5],2,2), second:patch([0,15],2,2), third:patch([0,25],2,2) };
    const original = lowerPuddles({ patches }, P);
    const moved = lowerPuddles({ patches: { ...patches, second:patch([0,18],2,2) } }, P);
    const other = w => w.quads.filter(q => q[0][1] < 10 || q[0][1] > 22);
    expect(other(moved)).toEqual(other(original));
    expect(moved.quads).not.toEqual(original.quads);
    const sky = lowerPuddles({ patches, reflection:'sky' }, P);
    expect(sky.quads).toEqual(original.quads);
    expect(prepareWetRoad(sky).reflect).toBe(false);
    expect(wetRoadScript(sky)).toContain('float puddle=(.88');
  });

  it('refuses a bad recipe, a park centre or a sloped face', () => {
    expect(() => readPuddles({ reflection:'raytrace', patches:{} })).toThrow(/reflection/);
    expect(() => readPuddles({ patches:{ bad:patch([0,0],-1,4) } })).toThrow(/size/);
    const spec = { patches:{ lamp:patch([1,1],2,2) } };
    expect(() => lowerPuddles(spec, { faces:[f('city:park',0,0,3,3)] })).toThrow(/lamp.*flat paving/);
    const road = f('city:road',0,0,3,3); road.corners[2][2] = .25; road.corners[3][2] = .25;
    expect(() => lowerPuddles(spec, { faces:[road] })).toThrow(/flat paving/);
  });
});
