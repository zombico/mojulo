import { expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest, validateHeroSpec } from '../../mcp/tools/layered.js';
import { compileLayered, auditLayered } from './station-loft.js';
import { bindLayered, validateRig, rigNodesAt } from './station-loft-rig.js';

const base = { cast: 'female', head: 'anime', animeStyle: 'modern-anime', look: 'heroine' };
const build = spec => expandLayeredManifest({ kind: 'layered', hero: heroRecord(spec) }).recipe;

it('leaves existing records alone and rejects incompatible frames', () => {
  expect(heroRecord({ ...base, animeShoulders: false })).toEqual(heroRecord(base));
  for (const change of [{ head: 'landmark' }, { core: 'streamlined' }, { laws: 21 }, { animeShoulders: 1 }])
    expect(validateHeroSpec({ ...base, animeShoulders: true, ...change }).join()).toMatch(/animeShoulders/);
});

for (const cast of ['female', 'male']) it('glides independently around the ' + cast + ' rib cage', () => {
  const spec = { ...base, cast, look: cast === 'female' ? 'heroine' : 'lead',
    animeNeck: 'segmented', animeElbows: 'rotor', outfit: { type: 'outfit', style: 'casual', laws: 20 } };
  const original = build(spec), recipe = build({ ...spec, animeShoulders: true });
  expect(recipe.rig.bones.slice(0, -4)).toEqual(original.rig.bones);
  const R = validateRig(recipe.rig), mesh = compileLayered(recipe), skin = bindLayered(mesh, recipe, R);
  expect(auditLayered(mesh).torso.pass).toBe(true);
  for (const s of ['L', 'R']) {
    const blade = R.boneIndex['scapula'+s], other = 'scapulaSup'+(s === 'L' ? 'R' : 'L');
    const parts = new Set(mesh.provenance.filter((p,i) => skin.joints[i].includes(blade)).map(p => p.part));
    expect([...parts]).toEqual(expect.arrayContaining(['torso', 'upperArm'+s, 'top_torso']));
    for (const pitch of [0, 84, -32, 142]) {
      const pose = { ['sh'+s]: { pitch, yaw: 0 }, ['elbow'+s]: 15 };
      const a = rigNodesAt({ ...R, directionalBlades: false }, pose).nodes;
      const b = rigNodesAt(R, pose).nodes;
      for (const key of [other, 'shoulder'+s, 'elbow'+s, 'wrist'+s]) expect(b[key]).toEqual(a[key]);
      const key = 'scapulaSup'+s;
      const outward = (b[key][0] - a[key][0]) * (s === 'R' ? 1 : -1);
      if (!pitch) expect(b[key]).toEqual(a[key]);
      else expect(outward * Math.sign(pitch)).toBeGreaterThan(.002);
      if (pitch === 142) expect(b['shoulder'+s][2]).toBeGreaterThan(R.joints['shoulder'+s][2]);
    }
  }
});

it('reuses the tiered shoulder indices and builds the new rotors on a minted anime frame', async () => {
  const { stampAuthoredMotion } = await import('./motion-stamp.js');
  const { figures } = stampAuthoredMotion({figures:{ lead:{hero:base} }});
  const recipe = build(figures.lead.hero), R = validateRig(recipe.rig);
  const prior = validateRig(build({...base,form:'tiered'}).rig);
  for (const side of ['R','L']) {
    const fold = 'shoulderFold'+side;
    expect(R.boneIndex[fold]).toBe(prior.boneIndex[fold]);
    expect(R.folds[fold].bones).toContain('scapula'+side);
    expect(recipe.parts['foreArm'+side].sharedElbow).toBe(true);
    expect(recipe.parts['shank'+side].sharedKnee).toBe(true);
    expect(recipe.parts['elbowBridge'+side]).toBeUndefined();
    expect(recipe.parts['kneeBridge'+side]).toBeUndefined();
    expect(recipe.parts['wristBridge'+side]).toBeDefined();
  }
},60000);
