import { expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { compileLayered } from './station-loft.js';
import { bindLayered, validateRig } from './station-loft-rig.js';
import { poseLayered } from './hero-gesture.js';
import { joinShorts } from './anime-hip.js';

for (const cast of ['female','male']) it('keeps the '+cast+' shorts connected across both hip folds', () => {
  const hero = heroRecord({ cast, head:'anime', animeStyle:'modern-anime', look:cast==='female'?'heroine':'lead',
    animeKnees:true, animePelvis:true, outfit:{ type:'outfit',style:'bikeShorts',laws:20 } });
  const { recipe } = expandLayeredManifest({ kind:'layered', hero });
  const R = validateRig(recipe.rig), mesh = compileLayered(recipe), skin = bindLayered(mesh,recipe,R);
  const edges = new Map(), seam = [];
  mesh.faces.forEach((tri,i)=>{
    const id = mesh.faceIds[i];
    if (!/^(bottomSeat_pelvis|bottomLeg_thigh[LR])\//.test(id)) return;
    if (id.startsWith('bottomSeat_pelvis/seam')) seam.push(tri);
    tri.forEach((a,j)=>{
      const b = tri[(j+1)%3], key = Math.min(a,b)+'/'+Math.max(a,b);
      if (!edges.has(key)) edges.set(key,[]);
      edges.get(key).push(Math.sign(b-a));
    });
  });
  expect(seam.length).toBeGreaterThan(0);
  expect([...edges.values()].filter(e=>e.length!==2 || e[0]===e[1])).toHaveLength(0);
  const used = [...new Set(seam.flat())];
  expect(used.every(i=>Math.abs(skin.weights[i].reduce((a,b)=>a+b)-1)<1e-8)).toBe(true);
  for (const side of ['L','R']) {
    const fold = R.boneIndex['hipFold'+side];
    expect(used.some(i=>skin.joints[i].includes(fold) && skin.weights[i][skin.joints[i].indexOf(fold)]>.2)).toBe(true);
  }
  for (const pose of [{},{crouch:1,hinge:45},{support:'L',hipR:{pitch:40},kneeR:70}]) {
    const {vertices} = poseLayered(mesh,recipe,pose,{R,skin}).mesh;
    expect(used.every(i=>vertices[i].every(Number.isFinite))).toBe(true);
  }
  const pinned = { ...recipe.parts, loop:{pin:{parent:'bottomSeat_pelvis'}} };
  expect(joinShorts(mesh,pinned,{})).toBe(mesh);
},30000);
