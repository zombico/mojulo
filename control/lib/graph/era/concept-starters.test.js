import { describe, expect, it } from 'vitest';
import { starter, kitCard } from './entries.js';
import { assembleStageScene, buildStageGeometry, planStage } from './stage.js';
const proofs = [
  ['ribbed-reliquary','reliquary','reliquary-back','reliquary-chest'],
  ['timber-mine','cut','mine-brace','mine-rail'],
  ['octagonal-well','wellhouse','well-vault','well-coping'],
];
describe('native concept starters', () => {
  it.each(proofs)('%s assembles its native geometry without rerouting doors', (id, room, a, b) => {
    const m = starter(id);
    const base = { ...m, plot: undefined };
    const plan = planStage(m), control = planStage(base);
    expect([plan.rooms, plan.links, plan.spawn]).toEqual([control.rooms, control.links, control.spawn]);
    const geo = buildStageGeometry(plan);
    for (const tag of [a,b]) expect(geo.faces.some(f=>f.group===`stage:${tag}`)).toBe(true);
    expect(geo.faces.every(f=>f.corners.flat().every(Number.isFinite))).toBe(true);
    expect(buildStageGeometry(control).faces.some(f=>f.group===`stage:${a}`)).toBe(false);
    const scene = assembleStageScene(m), plain = assembleStageScene(base);
    expect(scene.anchors.filter(a=>a.kind==='doorway')).toEqual(plain.anchors.filter(a=>a.kind==='doorway'));
    expect(scene.cameras[0].name).toBe('Chamber study');
    expect(kitCard(id).body).toContain('conceptRoom');
    if (id==='octagonal-well') {
      expect(scene.shafts).toHaveLength(1);
      const r=plan.rooms.find(r=>r.id===room), y=(r.y0+r.y1)/2, x=(r.x0+r.x1)/2;
      const hits=(X,Y)=>scene.colliders.some(b=>b.min[0]<=X && b.max[0]>=X && b.min[1]<=Y && b.max[1]>=Y && b.max[2]>=0.4);
      expect(hits(x,y)).toBe(true);
      for (const s of [-1,1]) for (let Y=r.y0+0.83;Y<r.y1-0.83;Y+=0.15)
        expect(hits(x+s*3,Y)).toBe(false);
    }
  },120_000);

  it('prevents overlap with an incompatible room or a doorway through the focal wall',()=>{
    const m=starter('ribbed-reliquary');
    expect(()=>planStage({...m,rig:null,plot:{passage:{conceptRoom:true}}})).toThrow(/reliquary needs/);
    const exit={id:'new-exit', x:3,y:18,w:4,d:5,h:4};
    expect(()=>planStage({...m,rooms:[...m.rooms,exit],links:[...m.links,{from:'reliquary',to:exit.id}]})).toThrow(/closed north focal wall/);
    const W=starter('octagonal-well');
    expect(()=>planStage({...W,plot:{wellhouse:{conceptRoom:true,oculus:{r:0.64}}}})).toThrow(/0.74 m radius/);
  });
});
