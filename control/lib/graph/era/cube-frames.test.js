import { describe, it, expect } from 'vitest';
import { HERO_CHASE, STYLISED_FRAME, STYLISED_CHASE, stylisedChase } from '../playscape/hero-chase.js';
import { readGeocube, geocubeFramesOf, stillFraming, STILLS, GROUND_STILL } from './geocube.js';
import { framedChase, framedVista, levelFrames } from '../gameworld/levels.js';

// the pitch (degrees below level) of a framing's eye toward its look point
const pitchOf = (eye, at) => (Math.atan2(eye[2] - at[2], Math.hypot(at[0] - eye[0], at[1] - eye[1])) * 180) / Math.PI;
const M = (cube) => ({ kind: 'geocube', cube, show: 'path' });

describe('the stylised chase', () => {
  it('looks down on the play about 15°, higher and farther than a person\'s chase', () => {
    const F = STYLISED_FRAME, p = pitchOf([-F.behind, 0, F.eyeH], [F.lead, 0, F.lookH]);
    expect(p).toBeGreaterThan(12);
    expect(p).toBeLessThan(18);
    expect(STYLISED_CHASE.height).toBeGreaterThan(HERO_CHASE.height);
    expect(STYLISED_CHASE.dist).toBeGreaterThan(HERO_CHASE.dist);
  });

  it('lays at a subject\'s own look height, the eye keeping its height over it', () => {
    const low = stylisedChase(0.5);
    expect(low.lookH).toBe(0.5);
    expect(STYLISED_CHASE.height - low.height).toBeCloseTo(0.6, 2);
  });
});

describe('the cube\'s frames in a level', () => {
  const F = geocubeFramesOf(M({ from: 'toy-hill', frames: { chase: true, vista: {} } }));

  it('reads its words, a vista a few metres up and level unless it says', () => {
    expect(geocubeFramesOf(M('toy-hill'))).toBeNull();
    expect(F.chase).toEqual({ behind: 7, eyeH: 4.5, lead: 6 });
    expect(F.vista).toEqual({ rise: 4, level: true });
    expect(() => readGeocube({ from: 'toy-hill', frames: { chase: { behind: 50 } } })).toThrow(/frames\.chase\.behind/);
    expect(() => readGeocube({ from: 'toy-hill', frames: { vista: { rise: 99 } } })).toThrow(/frames\.vista\.rise/);
    expect(() => readGeocube({ from: 'toy-hill', frames: { lens: 1 } })).toThrow(/not a setting/);
  });

  it('lays the chase on a follow camera on the hero, keeping its other words, and leaves every other camera as it was', () => {
    const steered = { rule: 'follow', target: 'hero', dist: 5.5, height: 2.4, lookH: 0.9, lead: 1.5, steer: 'trail' };
    const out = framedChase(F, steered);
    expect(out.steer).toBe('trail');
    expect(out.lookH).toBe(0.9);
    expect(out.height).toBeGreaterThan(steered.height);
    const side = { rule: 'side', target: 'hero', dist: 11 };
    expect(framedChase(F, side)).toBe(side);
    expect(framedChase(null, steered)).toBe(steered);
    expect(framedChase(F, { ...steered, dist: 0.5 }).dist).toBe(0.5);
  });

  it('lays the first look level toward the place, and as it was without the cube\'s word', () => {
    const ends = { spawn: [0, 0, 2], vista: [40, 0, 8] };
    expect(framedVista(null, ends, { height: 3 })).toEqual({ at: [40, 0, 8] });
    const V = framedVista(F, ends, { height: 3 });
    expect(V.rise).toBe(4);
    expect(V.at[2]).toBeCloseTo(2 + 3 + 4, 3);
  });

  it('takes the stage\'s own cube, else the world style\'s', () => {
    expect(levelFrames({ style: { geocube: { from: 'toy-hill', frames: { chase: true } } } }, { manifest: { kind: 'arena' } }).chase).toBeTruthy();
    expect(levelFrames({}, { manifest: M('toy-hill') })).toBeNull();
  });
});

describe('the ground still', () => {
  it('keeps low\'s eye but looks along the land, a little up, where low looks up into the sky', () => {
    expect(STILLS).toContain('ground');
    const base = { cameraPosition: [0, 0, 1.7], lookAt: [0, 20, 4] };
    const g = stillFraming(base, 'ground'), low = stillFraming(base, 'low');
    expect(g.cameraPosition).toEqual(low.cameraPosition);
    expect(-pitchOf(g.cameraPosition, g.lookAt)).toBeCloseTo(GROUND_STILL.up, 1);
    expect(-pitchOf(low.cameraPosition, low.lookAt)).toBeGreaterThan(GROUND_STILL.up * 2);
  });
});
