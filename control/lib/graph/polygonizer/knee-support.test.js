import { expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { compileLayered } from './station-loft.js';
import { bindLayered, packLayeredRig, validateRig } from './station-loft-rig.js';
import { correctiveRest } from './body-relational-correctives.js';
import { poseLayered } from './hero-gesture.js';
import { dot, len, sub, unit } from './body-relational-vec.js';

it('keeps both knees closed, rounds the cap and exports independent contact shapes', () => {
  const hero=heroRecord({cast:'female',form:'realistic',physique:{from:'athletic',laws:90}});
  const {recipe,dials}=expandLayeredManifest({kind:'layered',hero});
  const mesh=compileLayered(recipe,dials), R=validateRig(recipe.rig), skin=bindLayered(mesh,recipe,R);
  expect(correctiveRest(mesh,recipe,R.joints)).toBe(mesh.vertices);
  const used=new Set(mesh.faces.flat());
  for (const side of ['R','L']) {
    const thigh='thigh'+side, shin='shank'+side, knee='knee'+side;
    const a=recipe.parts[thigh], b=recipe.parts[shin];
    const rim=a.slots.map(slot=>mesh.pointIds.indexOf(thigh+'/'+a.stations.at(-1).id+'.'+slot));
    const ring=new Set(rim), directed=new Set();
    for (const face of mesh.faces) face.forEach((i,k)=>{
      const j=face[(k+1)%3];
      if (ring.has(i)&&ring.has(j)) directed.add(i+'/'+j);
    });
    expect(directed.size).toBe(2*rim.length);
    for (const slot of b.slots) expect(used.has(mesh.pointIds.indexOf(shin+'/'+b.stations[0].id+'.'+slot))).toBe(false);
    const root='hip'+side, tip='ankle'+side, span=len(sub(R.joints[root],R.joints[knee]));
    const cap=rim[a.slots.indexOf('front')], radius=len(sub(mesh.vertices[cap],R.joints[knee]));
    for (const dial of [0,80,110,135,150]) {
      const {nodes,mesh:posed}=poseLayered(mesh,recipe,{support:'none',[knee]:dial},{R,skin});
      const up=unit(sub(nodes[root],nodes[knee])), down=unit(sub(nodes[tip],nodes[knee]));
      const axis=unit(sub(up,down));
      const ratio=len(sub(posed.vertices[cap],nodes[knee]))/radius;
      expect(ratio).toBeGreaterThan(.9);
      expect(ratio).toBeLessThan(1.15);
      if (dial===150) expect(dot(up,down)).toBeGreaterThan(.9);
      let gap=Infinity;
      for (const i of used) {
        const part=mesh.provenance[i].part;
        if (part!==thigh && part!==shin) continue;
        const [,y,z]=sub(mesh.vertices[i],R.joints[knee]);
        if (y>=0 || Math.abs(z)<.07*span || Math.abs(z)>.7*span) continue;
        gap=Math.min(gap,dot(axis,sub(posed.vertices[i],nodes[knee]))*(part===thigh?1:-1));
      }
      expect(Number.isFinite(gap)).toBe(true);
      expect(gap/span).toBeGreaterThan(-.004);
    }
  }
  const curl=t=>({support:'none',kneeR:t*150});
  curl.once=true;
  const pack=packLayeredRig(mesh,skin,R,{palette:recipe.palette,clips:{curl},keys:3,correctives:recipe.correctives});
  const {targets}=pack.correctives;
  for (const id of ['kneeFlex','kneeContact','kneeFolded']) {
    for (const side of ['R','L']) {
      const index=targets.findIndex(t=>t.id===id+side);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(pack.clips.curl.cw[index]).toBe(0);
      expect(pack.clips.curl.cw[2*targets.length+index]).toBe(side==='R'?1:0);
    }
  }
},120000);
