import { describe, it, expect } from 'vitest';
import { controllableChannelScript } from './index.js';
import { flailDragScript } from './flail-drag.js';

// A DRAGGED FLAIL (flail-drag.js): a figure's `drag` hangs a chain and a ball from its held haft's end, dragged on the
// floor behind it as it moves, sparking where it scrapes; a page whose figures say none carries none of it.
const hero = { id: 'hero', kind: 'walker', transform: { pos: [0, 0, 1], heading: 0 }, rule: {}, body: {} };

describe('a dragged flail on the page', () => {
  it('is emitted only where a figure drags one, and parses', () => {
    const plain = controllableChannelScript([hero], null, { f: { rig: true, bones: [], parts: [], clips: {} } });
    expect(plain).not.toContain('__flailDrag');
    const html = controllableChannelScript([hero], null, { f: { rig: true, bones: [], parts: [], clips: {}, drag: { hand: 'L' } } });
    expect(html).toContain('function __flailDrag(e, m, rig, dt)');
    expect(html).toContain('__flailDrag(e, m, rigFig, dt)');
    expect(() => new Function('THREE', 'scene', '__world', 'document', `${flailDragScript()}; return __flailDrag;`)).not.toThrow();
  });

  it('lays its ball on the floor and drags it behind a body that walks, throwing sparks as it scrapes', () => {
    // (a stand-in THREE: vectors, matrices that carry a point as given, meshes that hold a place)
    class V { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } applyMatrix4() { return this; } normalize() { return this; } copy(v) { return this.set(v.x, v.y, v.z); } multiplyScalar() { return this; } }
    class O { constructor() { this.position = new V(); this.quaternion = { setFromUnitVectors() {} }; this.rotation = { z: 0 }; this.scale = { setScalar() {} }; this.visible = true; this.children = []; } add(c) { this.children.push(c); } rotateX() {} }
    const sprites = [];
    const THREE = { Vector3: V, Mesh: O, Group: O, Sprite: class extends O { constructor(m) { super(); this.material = m; sprites.push(this); } },
      MeshLambertMaterial: class {}, SpriteMaterial: class { constructor() { this.color = { set() {} }; } }, CanvasTexture: class {}, TorusGeometry: class {}, IcosahedronGeometry: class {}, ConeGeometry: class {}, AdditiveBlending: 2 };
    const document = { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
    const world = { time: 0 }, scene = { add() {} };
    const drag = new Function('THREE', 'scene', '__world', 'document', `${flailDragScript()}; return __flailDrag;`)(THREE, scene, world, document);
    // (a hand bone whose geometry's farthest corner is the haft's end, 1 m up; the body at the origin, walking +x)
    const geo = { getAttribute: () => ({ count: 2, getX: (i) => [0, 0][i], getY: () => 0, getZ: (i) => [0, 1][i] }) };
    const bone = { isMesh: true, geometry: geo, matrix: null, parent: null };
    const m = { scale: { x: 1 }, visible: true, at: [0, 0, 0], updateMatrixWorld() {}, localToWorld(v) { v.x += this.at[0]; v.y += this.at[1]; v.z += this.at[2]; } };
    const rig = { fig: { drag: { hand: 'L', ball: 0.1, slack: 1.4, links: 8 }, bones: [{ id: 'handL', head: [0, 0, 0] }] }, boneMeshes: [bone] };
    const e = { transform: { pos: [0, 0, 0], heading: 0 }, rule: {} };
    for (let f = 0; f < 120; f++) { world.time = f / 60; m.at[0] = e.transform.pos[0] = f * (1.2 / 60); drag(e, m, rig, 1 / 60); }
    const S = rig.__fd, B = S.pts[S.pts.length - 1];
    expect(B[2]).toBeCloseTo(0.1, 2);                   // on the floor (its radius over it)
    expect(B[0]).toBeLessThan(m.at[0] - 0.3);           // behind the walking body
    expect(sprites.length).toBeGreaterThan(0);          // sparks thrown
  });

  it('a blade\'s tip alone kicks sand up where it runs near the floor at pace, and hangs no chain', () => {
    class V { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } applyMatrix4() { return this; } }
    const sprites = [];
    const THREE = { Vector3: V, Sprite: class { constructor(m) { this.material = m; this.position = { set() {} }; this.scale = { setScalar() {} }; sprites.push(this); } },
      SpriteMaterial: class { constructor() { this.color = { set() {} }; } }, CanvasTexture: class {}, Mesh: class {}, Group: class {} };
    const document = { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
    const world = { time: 0 }, added = [], scene = { add(o) { added.push(o); } };
    const drag = new Function('THREE', 'scene', '__world', 'document', `${flailDragScript()}; return __flailDrag;`)(THREE, scene, world, document);
    // (the hand a metre up, its blade's point 0.85 under it: 15 cm over the floor, carried along at 1.5 m/s)
    const geo = { getAttribute: () => ({ count: 2, getX: () => 0, getY: () => 0, getZ: (i) => [0, -0.85][i] }) };
    const m = { scale: { x: 1 }, visible: true, at: [0, 0, 1], updateMatrixWorld() {}, localToWorld(v) { v.x += this.at[0]; v.y += this.at[1]; v.z += this.at[2]; } };
    const rig = { fig: { drag: { hand: 'R', tip: true, dust: '#d2b484' }, bones: [{ id: 'handR', head: [0, 0, 0] }] }, boneMeshes: [{ isMesh: true, geometry: geo, matrix: null, parent: null }] };
    const e = { transform: { pos: [0, 0, 0], heading: 0 }, rule: {} };
    for (let f = 0; f < 60; f++) { world.time = f / 60; m.at[0] = e.transform.pos[0] = f * (1.5 / 60); drag(e, m, rig, 1 / 60); }
    expect(sprites.length).toBeGreaterThan(0);
    expect(rig.__fd.pts).toBeUndefined();               // no chain
  });
});
