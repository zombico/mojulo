import { describe, it, expect } from 'vitest';
import { controllableChannelScript } from './index.js';
import { lanternScript } from './lantern.js';
import { readBestiary } from '../../../gameworld/foes.js';

// A LANTERN HUNG BEHIND A SHOULDER (lantern.js): a figure's `lantern` hangs a glowing lantern on a short chain from a
// hook behind its shoulder, swung as the body moves, and breaks it into motes of its colour when its bearer falls; a
// page whose figures carry none carries none of it. A foe entry's `lantern` (gameworld/foes.js) is its colour.
const hero = { id: 'hero', kind: 'walker', transform: { pos: [0, 0, 1], heading: 0 }, rule: {}, body: {} };

// (a stand-in THREE: vectors, matrices that carry a point as given, meshes that hold a place)
function stage() {
  class V { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } applyMatrix4() { return this; } normalize() { const l = Math.hypot(this.x, this.y, this.z) || 1; this.x /= l; this.y /= l; this.z /= l; return this; } }
  class O { constructor() { this.position = new V(); this.quaternion = { setFromUnitVectors() {} }; this.rotation = { x: 0, y: 0, z: 0 }; this.scale = { y: 1, setScalar() {} }; this.visible = true; this.children = []; } add(c) { this.children.push(c); } traverse(f) { f(this); for (const c of this.children) c.traverse ? c.traverse(f) : f(c); } }
  const sprites = [];
  class Mat { constructor() { this.color = { set() {} }; this.opacity = 1; } }
  const G = class {};
  const THREE = { Vector3: V, Mesh: O, Group: O, Sprite: class extends O { constructor(m) { super(); this.material = m; sprites.push(this); } },
    MeshLambertMaterial: Mat, MeshBasicMaterial: Mat, SpriteMaterial: Mat, CanvasTexture: class {}, ConeGeometry: G, BoxGeometry: G, IcosahedronGeometry: G, CylinderGeometry: G, AdditiveBlending: 2 };
  const document = { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
  const world = { time: 0 }, scene = { add() {} };
  const lantern = new Function('THREE', 'scene', '__world', 'document', `${lanternScript()}; return __lantern;`)(THREE, scene, world, document);
  return { lantern, sprites, world };
}

describe('a lantern hung behind a shoulder', () => {
  it('is emitted only where a figure carries one, and parses', () => {
    const plain = controllableChannelScript([hero], null, { f: { rig: true, bones: [], parts: [], clips: {} } });
    expect(plain).not.toContain('__lantern');
    const html = controllableChannelScript([hero], null, { f: { rig: true, bones: [], parts: [], clips: {}, lantern: { colour: '#8cc8ff', side: 'L' } } });
    expect(html).toContain('function __lantern(e, m, rig, dt)');
    expect(html).toContain('__lantern(e, m, rigFig, dt)');
  });

  it('hangs behind the shoulder away from the weapon hand and swings back under its hook as the body moves; its bearer down, it breaks into motes', () => {
    const { lantern, sprites, world } = stage();
    // (a rig of a torso and two shoulders, z up and its front +y, as a figure's rest frame is; its bones' matrices carry a
    // point as given in this stand-in, the body walking +x)
    const bones = [{ id: 'torso', head: [0, 0, 1.2] }, { id: 'upperArmL', head: [-0.2, 0, 1.5] }, { id: 'upperArmR', head: [0.2, 0, 1.5] }];
    const m = { scale: { x: 1 }, visible: true, at: [0, 0, 0], updateMatrixWorld() {}, localToWorld(v) { v.x += this.at[0]; v.y += this.at[1]; v.z += this.at[2]; } };
    const rig = { fig: { lantern: { colour: '#8cc8ff', side: 'L' }, bones }, boneMeshes: bones.map(() => ({ matrix: null })) };
    const e = { transform: { pos: [0, 0, 0], heading: 0 }, rule: {}, body: { hp: 10 } };
    for (let f = 0; f < 30; f++) { world.time = f / 60; lantern(e, m, rig, 1 / 60); }
    const S = rig.__ln, H = S.hook.p;
    // (the hook behind the left shoulder (its side, x < 0), behind the back (y < 0), over the shoulder's joint, on the torso)
    expect(bones[S.hook.bi].id).toBe('torso');
    expect(H[0]).toBeLessThan(0); expect(H[1]).toBeLessThan(0); expect(H[2]).toBeGreaterThan(1.5);
    // (still: hung its chain's length straight under the hook)
    expect(S.p[2]).toBeCloseTo(H[2] - S.len, 3); expect(S.p[0]).toBeCloseTo(H[0], 6);
    // (walked on: it swings off from under its hook, then settles back under it when the body stops)
    let swung = 0;
    for (let f = 30; f < 60; f++) { world.time = f / 60; m.at[0] = (f - 30) * (2 / 60); lantern(e, m, rig, 1 / 60); swung = Math.max(swung, Math.abs(S.p[0] - (m.at[0] + H[0]))); }
    expect(swung).toBeGreaterThan(0.01);
    for (let f = 60; f < 400; f++) { world.time = f / 60; lantern(e, m, rig, 1 / 60); }
    expect(Math.abs(S.p[0] - (m.at[0] + H[0]))).toBeLessThan(0.02);
    expect(S.L.visible).toBe(true);
    // (its bearer falls: the lantern gone, its light up out of it in motes)
    const before = sprites.length;
    e.body.hp = 0; lantern(e, m, rig, 1 / 60);
    expect(S.broken).toBe(true); expect(S.L.visible).toBe(false);
    expect(sprites.length - before).toBeGreaterThan(20);
  });

  it('is a foe entry\'s colour; anything else is refused', () => {
    const skin = { people: 'orc', gear: { right: { item: 'staff' } } };
    expect(readBestiary({ chief: { class: 'patrol', rank: 'miniboss', skin, lantern: '#8cc8ff' } }).chief.lantern).toBe('#8cc8ff');
    expect(readBestiary({ chief: { class: 'patrol', skin } }).chief.lantern).toBeUndefined();
    expect(() => readBestiary({ chief: { class: 'patrol', skin, lantern: 'blue' } })).toThrow(/lantern is the colour/);

  });
});
