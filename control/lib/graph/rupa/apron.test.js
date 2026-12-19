import {expect,it} from 'vitest';
import {apronRuntime,prepareApron} from './apron.js';
import {flow} from './fluid.js';
import {reachMatter} from '../../../scripts/north-reach-matter.mjs';
import {mountParticipants,fits} from '../scene/participant-world.js';
import {mountMemoryRuntime,mountStride} from './material-memory.js';
import {sceneryActors} from './actors.js';

const inputs=reachMatter().participantWorld.apron;
const plan=prepareApron(inputs);
function run(opts={},seconds=3){
  const tray=apronRuntime(plan);
  tray.reset(opts);
  for(let i=0;i<60*seconds;i++)tray.step(1/60);
  return tray;
}

it('agrees with stock flow over the same initial depths and concrete barrier',()=>{
  const tray=run({sea:true},0);
  const f=tray.state.field;
  const original=flow({...f,rock:f.h.slice(),fluid:{...f.fluid,matter:'seawater'}},{seconds:.5,maxDt:1/60});
  for(let i=0;i<30;i++)tray.step(1/60);
  expect(original.events).toHaveLength(32);
  expect(Math.max(...f.fluid.d.map((v,i)=>Math.abs(v-original.field.fluid.d[i])))).toBeLessThan(1e-10);
});

it('separates the density and viscosity changes in the narrow head interval',()=>{
  const saline={sea:true};
  for(const opts of [{},{viscosity:.00108},{...saline,reinforced:true},{...saline,bonded:true},{...saline,depth:.126}]){
    expect(run(opts).report()).toMatchObject({failed:0,downstream:0});
  }
  for(const opts of [saline,{...saline,viscosity:.001},{depth:.1271},{...saline,reinforced:true,depth:.128}]){
    const r=run(opts).report();
    expect(r.failed).toBe(32);
    expect(r.breach.how).toBe('tipped');
    expect(r.downstream).toBeGreaterThan(0);
    expect(r.volume).toBeCloseTo(r.input,10);
  }
});

it('resolves contact at the sampled depth and preserves volume during foot displacement',()=>{
  const tray=run({sea:true});
  const v=tray.report().volume;
  expect(tray.poolAt(0,-2,0)).toBeTruthy();
  expect(tray.poolAt(0,-2,5)).toBeNull();
  tray.onPlant({x:0,y:-2});
  expect(tray.report().displaced).toBeGreaterThan(0);
  expect(tray.report().volume).toBeCloseTo(v,10);
  tray.reset();tray.fill(.02);tray.step(.1);
  expect(tray.report().failed).toBe(32);
});

it('rejects invalid grids and keeps opening flow distinct from failure',()=>{
  expect(()=>prepareApron({...inputs,cell:0})).toThrow();
  expect(()=>prepareApron({...inputs,nx:10000})).toThrow();
  const w=apronRuntime(prepareApron({...inputs,opening:.1}));
  w.reset({bonded:true});w.step(.3);
  expect(w.report().downstream).toBeGreaterThan(0);
  expect(w.report().failed).toBe(0);
});

it('the wet field controls the same path after the old pool is removed',()=>{
  function walk(sea){
    const panels=plan.materials[0].bars.map((b,i)=>({box:[-1.33,-1.29,-5,-.875],rows:[2+i]}));
    const scene={participants:[{id:'walker',role:'pilot',support:'floor',at:[0,-5.95,0],rows:[0],heading:0,yawOffset:0}],
      participantWorld:{apron:{...plan,panels},gate:{box:[2,3,4,5],rows:[1],lift:4,top:4},
        height:1.85,radius:.32,bounds:[-7,7,-8,8],blocks:[],pool:[1,2,3,4]}};
    const w=mountParticipants(scene,new Float32Array(34*12),mountMemoryRuntime,mountStride,sceneryActors,fits,apronRuntime);
    w.resetTray({sea});
    w.step(2.5,0,0);w.step(3.5,0,1);
    return w;
  }
  const dry=walk(false),wet=walk(true);
  expect(dry.people[0].transform.pos).toEqual(wet.people[0].transform.pos);
  expect(dry.marks).toHaveLength(0);
  expect(wet.marks.filter(m=>m.kind==='wet')).toHaveLength(7);
  expect(wet.water.report().plants).toBe(7);
  wet.step(10,0,0);
  expect(wet.marks).toHaveLength(0);
});

it('drains the volume once, keeps the failed divider and cannot restart flow from residual momentum',()=>{
  const tray=run({depth:.1272},4),prior=tray.report();
  expect(prior.failed).toBe(32);
  expect(tray.drainAll()).toBeCloseTo(prior.input,12);
  expect(tray.drainAll()).toBe(0);
  tray.step(1/60);
  const after=tray.report();
  expect(after.drained).toBeCloseTo(prior.input,12);
  expect(after.volume).toBe(0);
  expect(after.time).toBeGreaterThan(prior.time);
  expect(after.breach).toEqual(prior.breach);
  expect(after.failed).toBe(32);
  expect(tray.state.field.fluid.q.every(q=>q===0)).toBe(true);
  tray.reset({depth:0});
  expect(tray.report().failed).toBe(0);
  expect(tray.report().drained).toBeUndefined();
});
