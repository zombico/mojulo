import { expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { compileLayered } from './station-loft.js';
import { bindLayered, packLayeredRig, validateRig } from './station-loft-rig.js';
import { correctiveRest } from './body-relational-correctives.js';
import { poseLayered } from './hero-gesture.js';
import { dot, len, sub, unit } from './body-relational-vec.js';

it('shares the elbow rim and drives contact independently in a packed curl', () => {
  const hero = heroRecord({cast:'female',form:'realistic',physique:{from:'athletic',laws:90}});
  const {recipe,dials} = expandLayeredManifest({kind:'layered',hero});
  const mesh = compileLayered(recipe,dials), R = validateRig(recipe.rig);
  const skin = bindLayered(mesh,recipe,R);
  expect(correctiveRest(mesh,recipe,R.joints)).toBe(mesh.vertices);
  const used = new Set(mesh.faces.flat());
  for (const side of ['R','L']) {
    const upper = 'upperArm'+side, lower = 'foreArm'+side;
    const a = recipe.parts[upper], b = recipe.parts[lower];
    const ring = a.slots.map(slot=>mesh.pointIds.indexOf(upper+'/'+a.stations.at(-1).id+'.'+slot));
    const edges = new Map();
    for (const face of mesh.faces) face.forEach((v,i)=>{
      const next = face[(i+1)%3];
      if (!ring.includes(v) || !ring.includes(next)) return;
      const key = v+'/'+next;
      edges.set(key,(edges.get(key)??0)+1);
    });
    expect(edges.size).toBe(2*ring.length);
    expect([...edges.values()].every(x=>x===1)).toBe(true);
    for (const slot of b.slots) {
      expect(used.has(mesh.pointIds.indexOf(lower+'/'+b.stations[0].id+'.'+slot))).toBe(false);
    }
    const e = 'elbow'+side, u = 'shoulder'+side, l = 'wrist'+side;
    const span = len(sub(R.joints[u],R.joints[e]));
    for (const angle of [90,120,145]) {
      const {mesh:posed,nodes} = poseLayered(mesh,recipe,{[e]:angle},{R,skin});
      const n = unit(sub(unit(sub(nodes[u],nodes[e])),unit(sub(nodes[l],nodes[e]))));
      let gap = Infinity, growth = 0;
      mesh.vertices.forEach((p,i)=>{
        const part = mesh.provenance[i].part;
        if (part!==upper && part!==lower) return;
        const rest = sub(p,R.joints[e]), v = sub(posed.vertices[i],nodes[e]);
        if (rest[1]<=0 || Math.abs(rest[2])<.06*span || Math.abs(rest[2])>.64*span) return;
        gap = Math.min(gap,dot(n,v)*(part===upper?1:-1));
        if (part===upper) growth = Math.max(growth,v[1]-rest[1]);
      });
      expect(Number.isFinite(gap)).toBe(true);
      expect(gap/span).toBeGreaterThan(-.005);
      if (angle===90) expect(growth/span).toBeGreaterThan(.02);
    }
  }
  const curl = t=>({elbowR:[0,90,145][Math.round(t*2)]});
  curl.once = true;
  const pack = packLayeredRig(mesh,skin,R,{palette:recipe.palette,clips:{curl},keys:3,correctives:recipe.correctives});
  const {targets} = pack.correctives;
  const values = k=>['elbowFlexR','elbowContactR','elbowFlexL','elbowContactL'].map(id=>
    pack.clips.curl.cw[k*targets.length+targets.findIndex(t=>t.id===id)]);
  expect(values(0)).toEqual([0,0,0,0]);
  expect(values(1)[0]).toBeGreaterThan(.8);
  expect(values(1).slice(1)).toEqual([0,0,0]);
  // The carrying angle leaves a 145° command just shy of full activation.
  expect(values(2)[1]).toBeCloseTo(1,2);
  expect(values(2).slice(2)).toEqual([0,0]);
  expect(values(2)[0]).toBe(1);
},120000);
