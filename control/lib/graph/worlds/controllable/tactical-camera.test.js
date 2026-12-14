import { it, expect } from 'vitest';
import { composeLive } from './compose.js';
import { infiltrationRoom } from '../../gameworld/infiltration-room.js';
import { tacticalBoom } from '../../scene/channels/controllable/tactical-camera.js';

const E = composeLive();
const camera = infiltrationRoom({feel:'steel-serpents'}, {movement:'stealth-operative',refs:{hero:'coral'}}).manifest.camera;
function setup(hz) {
  const c = {rule:camera, camYaw:0, transform:{pos:[0,0,0]}};
  const hero = {rule:{}, transform:{pos:[0,0,0],heading:Math.PI/2}};
  function run(seconds, input={}) {
    for(let i=0;i<Math.round(seconds*hz);i++) E.RULES.follow(c,input,1/hz,{byId:{hero}});
  }
  return {c,hero,run};
}
it.each([30,60,120])('keeps movement stable and recenters on release at %i Hz', hz=>{
  const {c,run}=setup(hz);
  run(2,{turn:1});
  expect(c.camYaw).toBe(0);
  run(2);
  expect(c.camYaw).toBeCloseTo(Math.PI/2,2);
});
it('lets manual look interrupt recenter and holds heading on a ledge',()=>{
  const {c,hero,run}=setup(60);
  run(0.1,{recenter:true});
  expect(c.camYaw).toBeGreaterThan(0);
  run(1/60,{lookDX:10});
  const yaw=c.camYaw;
  hero.ledge={};
  run(2,{forward:1});
  run(2);
  expect(c.camYaw).toBe(yaw);
  expect(c.boomLength).toBeGreaterThan(camera.tactical.distance);
  run(0.5,{recenter:true});
  expect(c.camYaw).toBeCloseTo(Math.PI/2);
});
it('keeps clearance at a wall, eases back out and flattens under a roof',()=>{
  const state={};
  const step=boxes=>tacticalBoom(state,[0,0,1],0,0.49,5.4,boxes,(_p,_d,n)=>n,1/60,0.14);
  expect(step([])[0]).toBeCloseTo(-5.4*Math.cos(0.49));
  const wall=[{min:[-1,-1,0],max:[-0.6,1,6]}];
  for(let i=0;i<60;i++) expect(step(wall)[0]).toBeGreaterThanOrEqual(-0.461);
  expect(step([])[0]).toBeGreaterThan(-1);
  const roof=[{min:[-6,-1,2.55],max:[1,1,3]}];
  for(let i=0;i<150;i++) expect(step(roof)[2]).toBeLessThan(2.411);
  expect(state.range).toBeGreaterThan(5.3);
});
