import { expect, it } from 'vitest';
import { fitFigureContinuity } from './figure-continuity.js';
import { ringSlots } from './body-relational-resample.js';
import { compileLayered } from './station-loft.js';
import { bodyFaceUVs } from '../epidermis/dermal-body.js';

function tube(n, heights, palm = false) {
  const slots = ringSlots(n);
  const stations = heights.map((z,i) => ({ id:'st'+i, points:Object.fromEntries(slots.map((key,j) => {
    const a = j*2*Math.PI/n;
    return [key, palm ? [.02*Math.cos(a),.03*Math.sin(a),z] : [.04*Math.sin(a),.04*Math.cos(a),z]];
  })) }));
  return { layer:1, slots, stations, caps:{ back:[0,0,heights[0]+.01], tip:[0,0,heights.at(-1)-.01] } };
}

it('replaces the two wrist fans with an oriented strip while preserving finger anchors', () => {
  const parts = { foreArmR:tube(24,[.28,.12,.05,.02,0]), handR:tube(8,[.01,-.025,-.1],true) };
  const rig = { joints:{ wristR:{at:[0,0,0]}, elbowR:{at:[0,0,.3]} } };
  const prior = compileLayered({parts});
  const fitted = fitFigureContinuity({parts,rig});
  expect(parts.foreArmR.sharedWrist).toBeUndefined();
  expect(fitted.parts.handR.stations.slice(1)).toEqual(parts.handR.stations.slice(1));
  const mesh = compileLayered(fitted);
  const armOnly = compileLayered({parts:{foreArmR:fitted.parts.foreArmR}});
  expect(armOnly.faces.some(f => f.includes(armOnly.pointIds.indexOf("foreArmR/tip")))).toBe(true);
  expect(mesh.faces.length).toBe(prior.faces.length);
  expect(mesh.pointIds).toEqual(prior.pointIds);
  expect(mesh.faceIds.filter(id => id.includes('/wrist.'))).toHaveLength(32);
  const edges = new Set();
  for (const tri of mesh.faces) tri.forEach((a,i) => {
    const b = tri[(i+1)%3];
    expect(edges.has(a+'/'+b)).toBe(false);
    edges.add(a+'/'+b);
  });
  for (const key of edges) expect(edges.has(key.split('/').reverse().join('/'))).toBe(true);
});

it('fills the lateral indentation symmetrically without moving the inner thigh or seat depth', () => {
  const row = (z,w,s) => ({points:{inner:[.01*s,0,z], outer:[w*s,.02,z]}});
  const thigh = s => ({stations:[row(.85,.16,s),row(.78,.145,s),row(.68,.17,s)]});
  const parts = { pelvis:{sharedHip:true,stations:[row(.86,.17,1),row(.94,.18,1)]}, thighR:thigh(1), thighL:thigh(-1) };
  const rig = { joints:{ hipR:{at:[0,0,.86]}, kneeR:{at:[0,0,.45]} } };
  const next = fitFigureContinuity({parts,rig}).parts;
  const {inner,outer} = next.thighR.stations[1].points;
  expect(inner).toEqual([.01,0,.78]);
  expect(outer[0]).toBeGreaterThan(.145);
  expect(outer.slice(1)).toEqual([.02,.78]);
  expect(next.thighL.stations[1].points.outer[0]).toBe(-outer[0]);
});

it('extends a skin rim across the bridge only on opted-in charts', () => {
  const chart = { faces:[[0,1,2]], where:[{key:'b'},{key:'a',i:0,j:0},{key:'a',i:0,j:1}],
    islands:{a:{id:'a',s:0,N:4,arc:[[0,.01]],G:[.04],y:[0],y0:0,capB:0}} };
  const layout = { page:128, mmPerTexel:1, rects:[{key:'a',density:1,x:32,y:32,w:64}] };
  const white = bodyFaceUVs(chart,layout)(0);
  const uv = bodyFaceUVs({...chart,joinedSkin:true},layout)(0);
  expect(uv[0]).toEqual(uv[1]);
  expect(uv[2]).toEqual([54/128,.75]);
  expect(uv[0]).not.toEqual(white[0]);
});

it('retains a full forearm triangle at a shared elbow', () => {
  const rim = {key:'arm',i:0,j:0};
  const chart = {faces:[[0,1,2]],where:[{key:'upper'},{key:'arm',i:1,j:0},{key:'arm',i:1,j:1}],
    elbowUV:new Map([[0,rim]]),islands:{arm:{id:'arm',s:0,N:4,arc:[[0,.01],[0,.01]],
      G:[.04,.04],y:[0,.01],y0:0,capB:0}}};
  const layout = {page:128,mmPerTexel:1,rects:[{key:'arm',density:1,x:32,y:32,w:64}]};
  const uv = bodyFaceUVs(chart,layout)(0);
  expect(uv[0][1]).not.toEqual(uv[1][1]);
  expect(uv[1][0]).not.toEqual(uv[2][0]);
});
