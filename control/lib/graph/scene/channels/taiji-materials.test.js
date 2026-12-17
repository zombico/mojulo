import {it,expect} from 'vitest';
import * as T from '../../../../public/vendor/three/three.module.min.js';
import {bendJet,carryMist,carryChips,fireAir} from './taiji-materials.js';
import {worldTaijiScript} from './world-taiji.js';
import {statusScript} from './status-channel.js';
import {LOOKS} from '../../playscape/elements/elements.js';
import {jetProfile,jetAt,jetHitTime,normalizeJets} from '../../materials/jet.js';
import {resolveFire,firePageChannel,fireKernel} from '../../fire/fire.js';
import {vayoPoints,vayoEnvelope} from '../../rupa/vayo.js';
import {solveLooseDebris} from '../../rupa/loose-debris.js';
import {MATTER} from '../../rupa/matter.js';
import {emitThreeWorld} from '../scene-three.js';

const spec={id:'gate',at:[0,0,0],height:.3,radius:3,lift:1,dust:0,leaves:0,
  influence:{fire:1,fountain:1,debris:1},branches:[{axis:[0,0,1],height:5}]};
function wind(f=spec){
  const host={};
  const step=Function('THREE','window','scene',worldTaijiScript([f])+'return stepWorldTaiji;')(T,host,new T.Scene());
  step(0);
  return host.__mojTaijiWind;
}
const fire=resolveFire({sources:[{kind:'brazier',at:[1,0,0]}]});
it('composes fire air, respects zero gain and changes real flame spines',()=>{
  const still=wind({...spec,influence:{fountain:1}});
  const a=fireAir(()=>[.1,0,0],wind());
  expect(a(1,0,1,0)[0]).toBe(.1);
  expect(a(1,0,1,0)[1]).toBeGreaterThan(0);
  expect(fireAir(null,still)(1,0,1,0)).toEqual([0,0,0]);
  expect(fireKernel(fire,a).flames(0,.6)[0].pts).not.toEqual(fireKernel(fire).flames(0,.6)[0].pts);
});
it('bends a ballistic jet only between its endpoints and reverses with chirality',()=>{
  const j=jetProfile({r0:.03,Q:.018,dir:[.1,0,1]}),end=jetHitTime(j,-.1);
  const sample=f=>{
    const out=new Float32Array(34);
    bendJet(out,wind(f),jetAt,j,[1,0,.2],1,end);
    return out;
  };
  const right=sample(spec),left=sample({...spec,chirality:'left'});
  expect([...right.slice(0,2),...right.slice(-2)]).toEqual([0,0,0,0]);
  expect(right[17]).toBeGreaterThan(0);
  expect(left[17]).toBeCloseTo(-right[17]);
  expect(sample({...spec,at:[20,0,0]}).every(v=>v===0)).toBe(true);
  const mist=[{p:[1,0,1],u:0},{p:[1,0,1],u:.5}];
  carryMist(mist,wind(),.8);
  expect(mist[0].p).toEqual([1,0,1]);expect(mist[1].p[1]).toBeGreaterThan(0);
});
it('kicks loose fragments once, replays and preserves floor contacts',()=>{
  const env=vayoEnvelope([0,0,0],{floor:0});
  const run=points=>solveLooseDebris(env,points,'lift',MATTER.stone,[],4);
  const carried=carryChips(vayoPoints,wind(),'lift',MATTER.stone.density);
  const tracks=run(carried);
  expect(tracks[0].samples).not.toEqual(run(vayoPoints)[0].samples);
  expect(tracks[0].samples).toEqual(run(carried)[0].samples);
  for(const tr of tracks) for(let i=2;i<tr.samples.length;i+=4)
    if(tr.samples[i]<tr.radius-1e-6)throw Error('ground penetration');
});
it('emits only opted-in adapters and samples before events',()=>{
  const cfg={fire:firePageChannel(fire),jets:normalizeJets([{at:[0,0,1]}])};
  const off=emitThreeWorld(cfg),on=emitThreeWorld({...cfg,taijiFields:[spec]});
  for(const name of ['function fireAir','uTjBend','function bendJet']){
    expect(off.includes(name)).toBe(false);expect(on.includes(name)).toBe(true);
  }
  expect(on).toMatch(/stepPhysics\(t\); [^\n]*stepWorldTaiji\([^\n]*stepEvents\(t\);/);
  const looks={dust:{...LOOKS.rise,debris:'lift'}};
  expect(statusScript(looks)).not.toContain('function carryChips');
  const src=statusScript(looks,[],{current:true});
  expect(src).toContain('function carryChips');
  expect(()=>Function(src)).not.toThrow();
});
