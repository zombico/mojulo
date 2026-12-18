import { expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest, validateHeroSpec } from '../../mcp/tools/layered.js';
import { compileLayered, auditLayered } from './station-loft.js';
import { bindLayered, validateRig, layeredClip } from './station-loft-rig.js';
import { poseLayered } from './hero-gesture.js';

const base = { cast: 'female', head: 'anime', animeStyle: 'modern-anime', look: 'heroine',
  tune: { upperArm: 1.045, forearm: .84 } };
const build = spec => expandLayeredManifest({ kind: 'layered', hero: heroRecord(spec) }).recipe;

it('keeps earlier recipes unchanged and restricts the fit to compatible frames', () => {
  expect(heroRecord({ ...base, animeElbows: false })).toEqual(heroRecord(base));
  for (const change of [{ head: 'landmark' }, { core: 'streamlined' }, { laws: 21 }, { animeElbows: 1 }])
    expect(validateHeroSpec({ ...base, animeElbows: true, ...change }).join()).toMatch(/animeElbows/);
});

it('keeps both elbow rims together throughout a wave with closed, independently exportable arms', () => {
  const spec = { ...base, animeElbows: true };
  expect(validateHeroSpec(spec)).toEqual([]);
  const original = build(base), recipe = build(spec);
  expect(recipe.rig).toEqual(original.rig);
  const mesh = compileLayered(recipe), audit = auditLayered(mesh);
  const R = validateRig(recipe.rig), skin = bindLayered(mesh, recipe, R);
  const clip = layeredClip(recipe.clips.wave, R);
  const pairs = [];
  for (const side of ['R', 'L']) {
    const a = 'upperArm' + side, b = 'foreArm' + side;
    for (const part of [a, b]) expect(audit[part]).toMatchObject({ pass: true, boundaryEdges: 0 });
    expect(recipe.parts[a].bind.blend.tip).toEqual({ ['elbowFold' + side]: 1 });
    expect(recipe.parts[b].bind.blend.back).toEqual({ ['elbowFold' + side]: 1 });
    for (const slot of recipe.parts[a].slots) {
      const pair = [mesh.pointIds.indexOf(a + '/st2.' + slot), mesh.pointIds.indexOf(b + '/st0.' + slot)];
      expect(Math.min(...pair)).toBeGreaterThanOrEqual(0);
      pairs.push(pair);
    }
  }
  for (let i = 0; i < 24; i++) {
    const { vertices } = poseLayered(mesh, recipe, clip(i / 24), { R, skin }).mesh;
    for (const [a, b] of pairs) expect(vertices[a]).toEqual(vertices[b]);
  }
});

for (const cast of ['female', 'male']) it('grades the ' + cast + ' rotor across the bend without moving joints', () => {
  const spec = { ...base, cast, look: cast === 'female' ? 'heroine' : 'lead', animeElbows: 'rotor' };
  expect(validateHeroSpec(spec)).toEqual([]);
  expect(heroRecord(spec).animeElbows).toBe('rotor');
  const recipe = build(spec), original = build({ ...spec, animeElbows: true });
  expect(recipe.rig.bones).toEqual(original.rig.bones);
  expect(recipe.rig.joints).toEqual(original.rig.joints);
  const mesh = compileLayered(recipe), audit = auditLayered(mesh);
  const R = validateRig(recipe.rig), skin = bindLayered(mesh, recipe, R);
  for (const side of ['R', 'L']) {
    const fold = 'elbowFold' + side;
    expect(recipe.rig.folds[fold].push).toBeLessThan(original.rig.folds[fold].push);
    for (const part of ['upperArm' + side, 'foreArm' + side]) {
      expect(audit[part]).toMatchObject({ pass: true, boundaryEdges: 0 });
      let previous = 1;
      for (let j = 0; j < 4; j++) {
        const i = mesh.pointIds.indexOf(part + '/stElbowArc' + j + '.front');
        expect(i).toBeGreaterThan(-1);
        const weight = skin.weights[i][skin.joints[i].indexOf(R.boneIndex[fold])];
        expect(weight).toBeGreaterThan(0);
        expect(weight).toBeLessThan(previous);
        previous = weight;
      }
    }
  }
  for (const angle of [0, 45, 90, 120]) {
    const pose = { shR: { yaw: -35, pitch: 63, roll: 85 }, elbowR: angle, wristR: { twist: -90, flex: 10 } };
    const { vertices } = poseLayered(mesh, recipe, pose, { R, skin }).mesh;
    for (const slot of recipe.parts.upperArmR.slots) {
      const at = id => vertices[mesh.pointIds.indexOf(id + '.' + slot)];
      expect(at('upperArmR/st2')).toEqual(at('foreArmR/st0'));
      for (const part of ['upperArmR', 'foreArmR']) {
        const p = at(part + '/stElbowArc0'), q = at(part + '/stElbowArc1');
        expect(Math.hypot(...p.map((x,i) => x - q[i]))).toBeLessThan(.04);
      }
    }
  }
});

it('assembles one closed arm with no internal ink caps before and after smoothing', () => {
  const recipe = build({ ...base, animeElbows: 'rotor', animeWrists: true, animeShoulders: true });
  for (const rounds of [0,1]) {
    const mesh = compileLayered({ ...recipe, smoothBody: { rounds } });
    for (const s of ['L','R']) {
      const upper = 'upperArm'+s, fore = 'foreArm'+s;
      const edges = new Map();
      mesh.faces.forEach((tri,i) => {
        const name = mesh.faceIds[i].split('/')[0];
        if (name !== upper && name !== fore) return;
        for (let j = 0; j < 3; j++) {
          const u = tri[j], v = tri[(j+1)%3];
          const key = Math.min(u,v)+'/'+Math.max(u,v);
          if (!edges.has(key)) edges.set(key,[]);
          edges.get(key).push({ name, sign: Math.sign(v-u) });
        }
      });
      const uses = [...edges.values()];
      expect(uses.filter(e => e.length !== 2 || e[0].sign === e[1].sign)).toEqual([]);
      expect(uses.filter(e => e[0].name !== e[1].name)).toHaveLength(recipe.parts[upper].slots.length * (rounds ? 2 : 1));
      expect(mesh.faceIds.some(id => id.startsWith(upper+'/tip.') || id.startsWith(fore+'/back.'))).toBe(false);
    }
  }
});
