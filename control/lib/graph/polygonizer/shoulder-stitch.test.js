import { expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { compileLayered } from './station-loft.js';
import { bindLayered, validateRig } from './station-loft-rig.js';
import { poseLayered } from './hero-gesture.js';
import { len, sub } from './body-relational-vec.js';

it('closes both realistic shoulder sockets and distributes an overhead reach', () => {
  const hero = heroRecord({cast:'female',form:'realistic',physique:{from:'athletic',laws:90}});
  const {recipe,dials} = expandLayeredManifest({kind:'layered',hero});
  const mesh = compileLayered(recipe,dials), R = validateRig(recipe.rig);
  const skin = bindLayered(mesh,recipe,R);
  const links = new Set(mesh.socketLinks.map(([i])=>i));
  for (const i of links) {
    expect(skin.weights[i].reduce((x,y)=>x+y,0)).toBeCloseTo(1,8);
  }
  const count = new Map();
  const edges = tri=>tri.map((a,k)=>[a,tri[(k+1)%3]]);
  for (const tri of mesh.faces) {
    if (!tri.some(v=>links.has(v))) continue;
    for (const [a,b] of edges(tri)) count.set(a+'/'+b,(count.get(a+'/'+b)??0)+1);
  }
  for (const side of ['R','L']) {
    const join = mesh.faces.filter((_,i)=>mesh.faceIds[i].startsWith('torso/shoulder'+side+'.'));
    expect(join.length).toBeGreaterThan(0);
    const seam = join.flatMap(edges);
    expect(seam.every(([a,b])=>count.get(a+'/'+b)===1 && count.get(b+'/'+a)===1)).toBe(true);
    const socket = 'shoulder'+side, elbow = 'elbow'+side;
    const span = len(sub(R.joints[socket],R.joints[elbow]));
    for (const angle of [0,45,90,135,180]) {
      const rad = angle*Math.PI/180;
      const arm = {x:(side==='R'?1:-1)*Math.sin(rad),y:0,z:-Math.cos(rad)};
      const {nodes,mesh:posed} = poseLayered(mesh,recipe,{['arm'+side]:arm},{R,skin});
      const axis = sub(nodes[elbow],nodes[socket]);
      expect(axis[2]/span).toBeCloseTo(arm.z,5);
      const extent = seam.map(([a,b])=>len(sub(posed.vertices[a],posed.vertices[b])));
      expect(Math.max(...extent)/span).toBeLessThan(.28);
      expect(Math.min(...extent)).toBeGreaterThan(1e-6);
    }
  }
},120000);
