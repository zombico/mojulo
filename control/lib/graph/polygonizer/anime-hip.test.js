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
    // The extra bend clearance must not form a second ridge above the hem.
    const name = 'bottomLeg_thigh'+side;
    const front = id => mesh.vertices[mesh.pointIds.indexOf(name+'/'+id+'.front')][1];
    const fitted = front('st1_st2_g475'), allowance = recipe.parts[name].stations
      .find(s=>s.id==='st1_st2_g500').points.front[1]-fitted;
    const clearance = front('st1_st2_g500')-fitted;
    expect(clearance).toBeGreaterThan(0);
    expect(clearance).toBeLessThan(.35*allowance);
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

it('reduces modern female rear projection together with the shorts and keeps the hip sockets and width', () => {
  const build = animePelvis => expandLayeredManifest({ kind:'layered', hero:heroRecord({
    cast:'female', head:'anime', animeStyle:'modern-anime', look:'heroine', animePelvis,
    outfit:{ type:'outfit', style:'bikeShorts', laws:20 },
  }) }).recipe;
  const base = build(false), fitted = build(true);
  expect(fitted.rig.joints).toEqual(base.rig.joints);
  const rear = (recipe,name) => -Math.min(...recipe.parts[name].stations.flatMap(row=>Object.values(row.points).map(p=>p[1])));
  for (const name of ['pelvis','bottomSeat_pelvis','bottomLeg_thighR','bottomLeg_thighL']) {
    const ratio = rear(fitted,name)/rear(base,name);
    expect(ratio).toBeGreaterThan(.73);
    expect(ratio).toBeLessThan(.88);
    const rows = base.parts[name].stations;
    expect(fitted.parts[name].stations.every(({points},i)=>Object.entries(points).every(([k,[x,y,z]])=>{
      const p = rows[i].points[k];
      return x===p[0] && z===p[2] && (p[1]<0 || y===p[1]);
    }))).toBe(true);
  }
  expect(rear(fitted,'bottomSeat_pelvis')).toBeGreaterThan(rear(fitted,'pelvis'));
});
