import { it, expect } from 'vitest';
import { prepareInterior } from './webgpu-interior.js';

const floor={group:'floor:skin',corners:[[0,0,0],[0,-12,0],[15,-12,0],[15,0,0]],outNormal:[0,0,1],fill:'#eeeeee'};
const pane={water:true,fill:'rgba(176,206,225,0.32)',corners:[[3,0,3],[6,0,3],[6,0,7],[3,0,7]]};
const shell={metersPerUnit:.3048,faces:[floor,pane],cameras:[],anchors:[]};
it('places a window source on the inside, scales once and never invents a sofa',()=>{
  const result=prepareInterior(shell,{});
  expect(result.payload.lights).toHaveLength(1);
  expect(result.payload.lights[0].position).toEqual([4.5*.3048,-1.25*.3048,5*.3048]);
  expect(result.cameras).toEqual([]);
  expect(result.payload.faces[0].corners[0][0]).toBeCloseTo(.9144);
  expect(pane.corners[0][0]).toBe(3);
  expect(prepareInterior(shell,{hour:'night'}).payload.lights).toEqual([]);
});
it('leaves explicit lighting, repeated meshes and unsupported units alone',()=>{
  for (const override of [{lights:[{}]},{repeats:[{}]},{metersPerUnit:1},{faces:[pane]}])
    expect(prepareInterior({...shell,...override},{})).toBeNull();
});
