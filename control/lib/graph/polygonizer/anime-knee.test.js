import { expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest, validateHeroSpec } from '../../mcp/tools/layered.js';
import { compileLayered, auditLayered } from './station-loft.js';
import { bindLayered, validateRig, rigNodesAt } from './station-loft-rig.js';
import { poseLayered } from './hero-gesture.js';
import { withAnimeKnees } from './anime-knee.js';

const base = { cast: 'female', head: 'anime', animeStyle: 'modern-anime', look: 'heroine' };
const build = spec => expandLayeredManifest({ kind: 'layered', hero: heroRecord(spec) }).recipe;

it('leaves prior records alone and limits the knee fit to adult anime frames', () => {
  expect(heroRecord({ ...base, animeKnees: false })).toEqual(heroRecord(base));
  for (const change of [{ head: 'landmark' }, { core: 'streamlined' }, { laws: 21 }, { animeKnees: 1 }])
    expect(validateHeroSpec({ ...base, animeKnees: true, ...change }).join()).toMatch(/animeKnees/);
});

for (const cast of ['female','male']) it('joins both '+cast+' knees through flexion without moving the feet', () => {
  const spec = { ...base, cast, look: cast === 'female' ? 'heroine' : 'lead',
    paint: [{ part: ['thigh','shank'], group: 'Skin' }, 'bikeShorts'],
    outfit: { type: 'outfit', style: 'bikeShorts', laws: 20 } };
  const original = build(spec), recipe = build({ ...spec, animeKnees: true });
  expect(recipe.rig.bones).toEqual(original.rig.bones);
  expect(recipe.rig.joints).toEqual(original.rig.joints);
  const old = validateRig(original.rig), R = validateRig(recipe.rig);
  const mesh = compileLayered(recipe), skin = bindLayered(mesh, recipe, R), audit = auditLayered(mesh);
  for (const s of ['R','L']) {
    const a = 'thigh'+s, b = 'shank'+s;
    for (const name of [a,b]) expect(audit[name].pass).toBe(true);
    const edges = new Map(), strip = [];
    mesh.faces.forEach((tri,i) => {
      const id = mesh.faceIds[i];
      if (!id.startsWith(a+'/') && !id.startsWith(b+'/')) return;
      if (id.startsWith(a+'/knee.')) strip.push(i);
      tri.forEach((u,j) => {
        const v = tri[(j+1)%3], key = Math.min(u,v)+'/'+Math.max(u,v);
        if (!edges.has(key)) edges.set(key,[]);
        edges.get(key).push(Math.sign(v-u));
      });
    });
    expect(strip.length).toBeGreaterThan(0);
    expect(strip.every(i => mesh.groups[i] === 'Skin')).toBe(true);
    expect([...edges.values()].filter(e => e.length !== 2 || e[0] === e[1])).toHaveLength(0);
    for (const angle of [0,35,65,90,110,120]) {
      const pose = { support: s === 'R' ? 'L' : 'R', ['hip'+s]: { pitch: .48*angle }, ['knee'+s]: angle };
      const prev = rigNodesAt(old,pose).nodes, { nodes, mesh: posed } = poseLayered(mesh,recipe,pose,{ R,skin });
      for (const key of ['hip','knee','ankle','toeTip']) expect(nodes[key+s]).toEqual(prev[key+s]);
      // Along the bisector, the front of the knee should stay ahead
      // of the adjacent rings and within 1.3 rest radii of its pivot.
      if (angle >= 65) {
        const pivot = nodes['knee'+s], tip = nodes['kneeFold'+s];
        const delta = tip.map((x,j) => x-pivot[j]);
        const outward = delta.map(x => x/Math.hypot(...delta));
        const depth = id => posed.vertices[mesh.pointIds.indexOf(id+'.front')]
          .reduce((d,x,j) => d+(x-pivot[j])*outward[j],0);
        const radius = recipe.rig.folds['kneeFold'+s].push/.22;
        const front = Math.max(depth(a+'/st4'), depth(b+'/st0'));
        expect(front).toBeGreaterThan(Math.max(depth(a+'/stKneeArc'),depth(b+'/stKneeArc')));
        expect(front).toBeLessThan(1.3*radius);
      }
      for (const i of strip) {
        const [p,q,r] = mesh.faces[i].map(j => posed.vertices[j]);
        const u = p.map((x,j) => x-q[j]), v = r.map((x,j) => x-q[j]);
        expect(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])).toBeGreaterThan(1e-9);
      }
    }
  }
  const pinned = { ...original, parts: { ...original.parts, tab: { pin: { face: 'shankR/st0-'+original.parts.shankR.stations[1].id+'.k0.a' } } } };
  const fit = withAnimeKnees(pinned);
  expect(fit.parts.shankR).toBe(original.parts.shankR);
  expect(fit.parts.thighR).toBe(original.parts.thighR);
});
