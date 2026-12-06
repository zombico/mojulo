// rig-import: a rigged humanoid made elsewhere read into layer 0's pack (docs/foes.md), its bones by name, in the native
// frame whatever the file's, each triangle on the bone that moves it, and every layer-0 shelf taking it as our own
import { describe, it, expect } from 'vitest';
import { importRig, vrmOfName, MODEL_REQUIRED } from './rig-import.js';
import { humanoidParents, tposeFrames } from '../figures/rig-tpose.js';
import { wreckGroups } from './channels/wreck-channel.js';
import { slashPlane, cleaveFigure } from './rig-cleave.js';
import { shedParts } from './rig-shed.js';
import { T, TOP, skinnedGlb } from './rig-import.fixture.js';

const bone = (pack, id) => pack.bones.find((b) => b.id === id);
const faces = (pack, id) => pack.parts[pack.bones.findIndex((b) => b.id === id)]?.faces ?? 0;

describe('a model\'s bones, by name', () => {
  it('reads each convention\'s names as the humanoid bone they are', () => {
    // (one name per convention: Mixamo, Unreal, Rigify, VRM, 3ds Max Biped; a finger, an end and a twist ride)
    expect(['mixamorig:LeftArm', 'upperarm_l', 'DEF-upper_arm.L', 'leftUpperArm', 'Bip01 L UpperArm'].map(vrmOfName)).toEqual(Array(5).fill('leftUpperArm'));
    expect(['mixamorig:RightLeg', 'calf_r', 'DEF-shin.R', 'rightLowerLeg'].map(vrmOfName)).toEqual(Array(4).fill('rightLowerLeg'));
    expect(['mixamorig:LeftHandIndex1', 'mixamorig:HeadTop_End', 'upperarm_twist_01_l', 'mixamorig:LeftEye'].map(vrmOfName)).toEqual([null, null, null, null]);
  });

  it('stands on the hero\'s bone ids, so the T-pose mold, the cuts and the library read it unchanged', () => {
    const { pack, ledger } = importRig(skinnedGlb());
    expect(pack.bones.map((b) => b.id)).toEqual(['pelvis', 'lumbar', 'torso', 'neck', 'head', 'clavicleL', 'upperArmL', 'foreArmL', 'handL', 'thighL', 'shankL', 'footL', 'toesL', 'clavicleR', 'upperArmR', 'foreArmR', 'handR', 'thighR', 'shankR', 'footR', 'toesR']);
    expect(tposeFrames(pack.bones)).toHaveLength(pack.bones.length);
    expect(humanoidParents(pack.bones)[pack.bones.findIndex((b) => b.id === 'handL')]).toBe(pack.bones.findIndex((b) => b.id === 'foreArmL'));
    expect(ledger.bones.upperArmL).toBe('mixamorig:LeftArm');
  });

  it('read lit, its parts carry their own colour and each corner\'s normal, for the page\'s cast rig; absent, shaded and none', () => {
    const plain = importRig(skinnedGlb()).pack, lit = importRig(skinnedGlb(), { lit: true }).pack;
    const i = plain.parts.findIndex(Boolean), P0 = plain.parts[i], P1 = lit.parts[i];
    expect(P0.nrm).toBeUndefined();
    expect(Buffer.from(P1.nrm, 'base64').length / 4).toBe(Buffer.from(P1.pos, 'base64').length / 4);
    // (the studio key only darkens: the lit read's colours are its own, never under the shaded ones)
    const c0 = Buffer.from(P0.col, 'base64'), c1 = Buffer.from(P1.col, 'base64');
    expect([...c1].every((v, k) => v >= c0[k])).toBe(true);
  });

  it('refuses a model with no skeleton, and one missing a humanoid bone, naming what is missing', () => {
    expect(() => importRig(skinnedGlb({ skin: false }))).toThrow(/no skin/);
    expect(() => importRig(skinnedGlb({ names: Object.keys(T).filter((n) => n !== 'LeftHand' && n !== 'LeftHandIndex1') }))).toThrow(new RegExp(`no ${MODEL_REQUIRED.find((v) => v === 'leftHand')}`));
  });
});

describe('a model\'s bones, by its shape', () => {
  // (both hands bare, so the arms mirror; the names then taken away as a file without humanoid words has them)
  const BARE = Object.keys(T).filter((n) => n !== 'LeftHandIndex1');
  const near = (a, b) => { for (const id of a.bones.map((x) => x.id)) for (const k of ['head', 'tail']) bone(b, id)[k].forEach((v, i) => expect(v).toBeCloseTo(bone(a, id)[k][i], 3)); };
  const numbered = (n) => { const side = /^Left/.test(n) ? '_L' : /^Right/.test(n) ? '_R' : ''; return `joint${side}_${Object.keys(T).indexOf(n)}`; };

  it('reads numbered chains as the humanoid their shape is, its sides by their names, as the names would have', () => {
    const byName = importRig(skinnedGlb({ names: BARE })).pack;
    const { pack, ledger } = importRig(skinnedGlb({ names: BARE, rename: numbered }));
    expect(ledger.how).toBe('shape');
    expect(pack.bones.map((b) => b.id)).toEqual(byName.bones.map((b) => b.id));
    near(byName, pack);
  });

  it('reads a skeleton with no names at all, its sides by glTF\'s facing (+z forward)', () => {
    const byName = importRig(skinnedGlb({ names: BARE })).pack;
    const { pack, ledger } = importRig(skinnedGlb({ names: BARE, rename: () => '' }));
    expect(ledger.how).toBe('shape');
    near(byName, pack);
    expect(bone(pack, 'thighR').head[0]).toBeGreaterThan(0);
  });

  it('takes a palm for the hand on a side that has none, and lets it ride where there is one', () => {
    const palms = (n) => ({ LeftHand: 'Palm.L', RightHand: 'Palm.R' }[n] ?? `mixamorig:${n}`);
    const { pack, ledger } = importRig(skinnedGlb({ names: BARE, rename: palms }));
    expect(ledger.how).toBe('name');
    expect(ledger.bones.handL).toBe('Palm.L');
    expect(vrmOfName('Palm2.L')).toBe('leftPalm');
    expect(importRig(skinnedGlb()).ledger.how).toBe('name');
  });

  it('says why a skeleton is not a humanoid by its shape either', () => {
    // (the legs taken off: no joint sends a mirrored pair down)
    const legless = BARE.filter((n) => !/Leg|Foot|Toe/.test(n));
    expect(() => importRig(skinnedGlb({ names: legless, rename: numbered }))).toThrow(/by its shape: no joint sends a mirrored pair/);
  });
});

describe('a model\'s rest, in the native frame', () => {
  it('stands it up, its right on +x and its face to +y, on the floor over its hips, at its own height', () => {
    const { pack } = importRig(skinnedGlb());
    expect(bone(pack, 'thighR').head[0]).toBeGreaterThan(0);
    expect(bone(pack, 'toesL').tail[1]).toBeGreaterThan(bone(pack, 'footL').head[1]);
    expect(bone(pack, 'pelvis').head.slice(0, 2)).toEqual([0, 0]);
    expect(pack.figH).toBeCloseTo((TOP - (9 - 2.5)) / 100 + 0.04, 1);
  });

  it('reads the same body from a file turned another way (the frame is the body\'s, not the file\'s)', () => {
    const a = importRig(skinnedGlb()).pack, b = importRig(skinnedGlb({ rootRotation: [0, 1, 0, 0] })).pack;   // turned half about up
    for (const id of ['head', 'handR', 'toesL']) for (const k of ['head', 'tail']) bone(b, id)[k].forEach((v, i) => expect(v).toBeCloseTo(bone(a, id)[k][i], 3));
  });

  it('scales to the height it is stood at', () => {
    const a = importRig(skinnedGlb()).pack, b = importRig(skinnedGlb(), { height: 2 * a.figH }).pack;
    expect(b.figH).toBeCloseTo(2 * a.figH, 3);
    expect(bone(b, 'head').head[2]).toBeCloseTo(2 * bone(a, 'head').head[2], 3);
  });
});

describe('a model\'s parts', () => {
  it('lays each triangle on the bone that moves it, a finger\'s on its hand', () => {
    const { pack, ledger } = importRig(skinnedGlb());
    expect(faces(pack, 'upperArmR')).toBe(12);
    expect(faces(pack, 'handL')).toBe(24);
    expect(ledger.triangles).toBe(12 * Object.keys(T).length);
  });

  it('is the same bytes from the same file', () => {
    expect(JSON.stringify(importRig(skinnedGlb()).pack)).toBe(JSON.stringify(importRig(skinnedGlb()).pack));
  });

  it('hangs a joint under no humanoid one (a flat skeleton\'s) on its nearest at rest, a finger on its hand, never the hips', () => {
    const tree = importRig(skinnedGlb()).pack, flat = importRig(skinnedGlb({ flat: ['LeftHandIndex1'] })).pack;
    expect(faces(flat, 'handL')).toBe(faces(tree, 'handL'));
    expect(faces(flat, 'pelvis')).toBe(faces(tree, 'pelvis'));
  });

  it('read indexed, its corners shared and its triangles an index, the same triangles as read whole', () => {
    const whole = importRig(skinnedGlb(), { lit: true }).pack, ix = importRig(skinnedGlb(), { lit: true, indexed: true }).pack;
    const f32 = (b) => { const u = Buffer.from(b, 'base64'); return new Float32Array(u.buffer, u.byteOffset, u.length / 4); };
    whole.parts.forEach((W, i) => {
      if (!W) return expect(ix.parts[i]).toBeNull();
      const I = ix.parts[i], u = Buffer.from(I.idx, 'base64'), at = new Uint32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)), p = f32(I.pos), q = f32(W.pos);
      expect(at.length).toBe(W.faces * 3);
      // (a box's eight corners, where whole it is its twelve triangles' thirty-six)
      expect(p.length / 3).toBeLessThan(q.length / 3);
      at.forEach((v, k) => [0, 1, 2].forEach((c) => expect(p[v * 3 + c]).toBe(q[k * 3 + c])));
    });
  });

  it('read with its maps, painted from its own image at each corner\'s place on it, its cut-out kept; else sampled', () => {
    const sampled = importRig(skinnedGlb({ texture: true, colour: [1, 1, 1, 1] }), { lit: true }).pack;
    const { pack } = importRig(skinnedGlb({ texture: true, colour: [1, 1, 1, 1] }), { lit: true, maps: true });
    expect(sampled.paintTex).toBeUndefined();
    expect(pack.paintTex).toMatchObject({ url: expect.stringMatching(/^data:image\/png;base64,/), alphaMask: true });
    const P = pack.parts.find(Boolean), uv = Buffer.from(P.uv, 'base64');
    expect(uv.length / 8).toBe(P.faces * 3);
    // (the colour its factor alone, the image the page's texture: white, where sampled it is the texel's)
    expect([...Buffer.from(P.col, 'base64')].every((v) => v === 255)).toBe(true);
    expect([...Buffer.from(sampled.parts.find(Boolean).col, 'base64')].some((v) => v < 255)).toBe(true);
    // (a model read without its maps is as it was)
    expect(JSON.stringify(importRig(skinnedGlb()).pack)).toBe(JSON.stringify(importRig(skinnedGlb(), { maps: true }).pack));
  });

  it('takes every layer-0 cut: a dismantle at its joints, a cleave through its parts, nothing to shed into itself', () => {
    const { pack } = importRig(skinnedGlb());
    const parent = humanoidParents(pack.bones);
    // (every joint lets go, a bone shorter than the ride riding its parent's piece)
    const long = pack.bones.filter((b) => Math.hypot(...b.tail.map((v, i) => v - b.head[i])) >= 0.065).length;
    expect(wreckGroups(pack.bones, parent, { sever: 'all', ride: 0.065 }).groups.length).toBeGreaterThanOrEqual(long);
    expect(wreckGroups(pack.bones, parent, { sever: 'head' }).groups).toHaveLength(2);
    expect(Object.keys(cleaveFigure(pack, { plane: slashPlane(pack.figH, { seed: 3 }) }).cut).length).toBeGreaterThan(0);
    expect(shedParts(pack, pack)).toEqual({});
  });
});
