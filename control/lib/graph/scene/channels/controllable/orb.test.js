// A GLOW MEMBER's ORB on the page (gameworld characters.js `glow`, index.js ORB_MAKE, ORB_SYNC, ORB_LIGHTS): drawn, bobbed
// and lit only on a page one of whose entities is an orb; every other page as it was.
import { describe, it, expect } from 'vitest';
import { emitThreeWorld } from '../../scene-three.js';
import { ORB_LIGHT } from './index.js';

const hero = { id: 'p1', pilotable: true, transform: { pos: [0, 0, 0], heading: 0 }, rule: { type: 'platform', eye: 1, speed: 6, collideHeight: 1.6 }, body: { type: 'mesh', shape: 'box', size: [0.5, 0.4, 1.6] } };
const orb = { id: 'fairy', team: 'party', rule: { type: 'ai', mind: { motivation: 'escort', aggressiveness: 'passive' }, trail: true, escort: 'p1', followDist: 0.7, flank: 0.45, eye: 1.35 }, body: { type: 'mesh', orb: true, color: '#8cc8ff', radius: 0.08, marker: false }, transform: { pos: [-0.7, 0.45, 1.35], heading: 0 } };
const floor = { corners: [[-6, -6, 0], [6, -6, 0], [6, 6, 0], [-6, 6, 0]], normal: [0, 0, 1], fill: '#23272e' };
const page = (entities, camera = { rule: 'side', target: 'p1' }) => emitThreeWorld({ faces: [floor], entities, camera, inline: true });

describe('a glow member\'s orb on the page', () => {
  it('a page with an orb draws it, bobs it and lights what is near it, through the shot light', () => {
    const P = page([hero, orb]);
    expect(P).toContain('b.orb');
    expect(P).toContain('userData.orb');
    expect(P).toContain('function __orbLights');
    expect(P).toContain(`reach: ${ORB_LIGHT.reach}`);
    expect(P).toContain('__shotLights');
  });
  it('a page with none carries none of it', () => {
    const P = page([hero]);
    for (const s of ['b.orb', 'userData.orb', '__orbLights', '__shotLights']) expect(P).not.toContain(s);
  });
  it('a side map\'s page keeps its own shot light, the orb drawn on it', () => {
    const P = page([hero, orb], { rule: 'side-map', target: 'p1', screen: [24, 13.5], dist: 18, zones: [{ rect: [-20, 20, -2, 10], lock: 'z', checkpoint: [0, 0] }] });
    expect(P).toContain('b.orb');
    expect(P).not.toContain('__orbLights');
    expect(P.match(/const __shotLights =/g)).toHaveLength(1);
  });
});
