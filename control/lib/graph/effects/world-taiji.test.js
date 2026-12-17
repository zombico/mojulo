import { expect, it } from 'vitest';
import { makeWorldTaiji, readWorldTaiji } from './world-taiji.js';
import { worldTaijiScript } from '../scene/channels/world-taiji.js';
import * as THREE from '../../../public/vendor/three/three.module.min.js';

const field = { id:'courtyard', at:[0,0,0], seed:0, dust:1 };
function make(spec) {
  const compiled=makeWorldTaiji(readWorldTaiji([spec])[0]);
  return (t,w)=>{
    const xyz=new Float64Array(3);
    return compiled.write(t,w,xyz) ? [...xyz] : null;
  };
}
it('validates before emission, including mutually exclusive anchors and bounded budgets',()=>{
  for(const bad of [{path:[[0,0,0],[1,2,3]]},{axis:[0,0,0]},{dust:530},{dust:0},
    {sheer:1},{period:5},{at:[NaN,0,0]},{duration:0},{turns:-1},{id:''},{chirality:'unknown'}])
    expect(()=>readWorldTaiji([{...field,...bad}])).toThrow(/taijiFields/);
  expect(()=>readWorldTaiji([field,field])).toThrow(/unique/);
  expect(()=>readWorldTaiji(Array(9).fill(field))).toThrow(/8/);
  expect(worldTaijiScript([])).toBe('');
});
it('opposite winding, a stationary baseline and rewind all use absolute time',()=>{
  const a=make(field),b=make({...field,chirality:'left'}),c=make({...field,turns:0,lift:0});
  const [x,y]=a(0);
  const cross=([p,q])=>x*q-y*p;
  expect(cross(a(.2))).toBeGreaterThan(0);
  expect(cross(b(.2))).toBeCloseTo(-cross(a(.2)),9);
  expect(c(3)).toEqual(c(0));
  const initial=a(.2);a(7);expect(a(.2)).toEqual(initial);
  expect(make(field)(.2)).toEqual(initial);
});
it('follows the path by distance, keeps the axis and hides missing bodies',()=>{
  const spec={id:'path',dust:1,turns:0,lift:0,period:8,path:[[0,0,0],[1,0,0],[4,0,0]],start:1,duration:9};
  const path=make(spec);
  expect(path(0)).toBeNull();
  expect(path(3)[0]-path(1)[0]).toBeCloseTo(2);
  expect(path(5)[0]-path(1)[0]).toBeCloseTo(4);
  expect(path(9)).toEqual(path(1));expect(path(10)).toBeNull();
  const clock=make({...field,turns:0,axis:[2,0,0],height:10});
  expect(clock(.1)[0]).not.toBe(clock(0)[0]);
  expect(clock(.1).slice(1)).toEqual(clock(0).slice(1));
  const follow=make({id:'actor',follow:'hero',offset:[0,0,1],dust:1,seed:0});
  expect(follow(0)).toBeNull();
  expect(follow(0,{byId:{hero:{pos:[0,0,2]}}})[2]).toBeCloseTo(make(field)(0)[2]+3);
});
it('executes the emitted source against Three.js, escapes names and reuses buffers',()=>{
  const scene=new THREE.Scene();
  const source=worldTaijiScript([{...field,id:'</script>',leaves:4,duration:2}]);
  expect(source).not.toContain('</script>');
  const tick=Function('THREE','scene','window',source+'return stepWorldTaiji;')(THREE,scene,{});
  tick(0);
  expect(scene.children.map(o=>o.geometry.attributes.position.count)).toEqual([1,4]);
  const buf=scene.children[0].geometry.attributes.position.array;
  const original=buf.slice();
  tick(1);expect(buf).not.toEqual(original);
  tick(2);expect(scene.children.every(o=>!o.visible)).toBe(true);
  tick(0);expect(buf).toEqual(original);
});

const fork={...field,height:2,radius:.35,dust:128,turns:.24,lift:1,branches:[
  {axis:[-1,0,1],radius:.22,chirality:'left',turns:.7,band:.36,width:.16},
  {axis:[1,0,1],radius:.22,branches:[{axis:[0,1,1],height:1}]},
]};
it('bounds the whole tree, inherits controls and rejects child anchors and budgets',()=>{
  const [f]=readWorldTaiji([fork]);
  expect(f.branches[1].branches[0]).toMatchObject({radius:.22,turns:.24,chirality:'right'});
  for (const bad of [{axis:[0,0,0]},{dust:1},{at:[1,2,3]},{band:2},{width:0},{turns:5},{chirality:'no'}])
    expect(()=>readWorldTaiji([{...fork,branches:[{axis:[1,0,1],...bad}]}])).toThrow(/branches\[0\]/);
  expect(()=>readWorldTaiji([fork,{...fork,id:'two'},{...field,id:'three'}])).toThrow(/8/);
});
it('splits the same buffer between both routes, replays and crosses forks continuously',()=>{
  const field=makeWorldTaiji(readWorldTaiji([fork])[0]);
  const xyz=new Float64Array(fork.dust*3);
  field.write(0,null,xyz);
  const start=xyz.slice();
  let crossings=0;
  for(let j=1;j<=600;j++){
    const before=xyz.slice();
    field.write(j/100,null,xyz);
    for(let i=0;i<xyz.length;i+=3) {
      if(before[i+2]>1.95 && before[i+2]<2.05) {
        const delta=Math.hypot(xyz[i]-before[i],xyz[i+1]-before[i+1],xyz[i+2]-before[i+2]);
        if (!(delta<.06)) throw new Error('discontinuous branch '+delta);
        crossings++;
      }
    }
  }
  expect(crossings).toBeGreaterThan(100);
  expect(xyz.some((x,i)=>i%6===0 && x < -1)).toBe(true);
  expect(xyz.some((x,i)=>i%6===3 && x > 1)).toBe(true);
  field.write(0,null,xyz);
  expect(xyz).toEqual(start);
});
it('carries child bases with the actor and uses child shear controls in emitted receivers',()=>{
  const scene=new THREE.Scene(),host={};
  const spec={...fork,at:undefined,follow:'hero',influence:{dust:1,cloth:1}};
  const tick=Function('THREE','scene','window',worldTaijiScript([spec])+'return stepWorldTaiji;')(THREE,scene,host);
  const shader={uniforms:{}};
  host.__mojWake.bind(shader);
  const u=shader.uniforms;
  tick(1,{byId:{hero:{pos:[3,0,0]}}});
  expect(scene.children).toHaveLength(1);
  expect(scene.children[0].geometry.attributes.position.count).toBe(128);
  expect(u.uTjBase.value.map(b=>b.w)).toEqual([.35,.22,.22,.22]);
  expect(u.uTjBase.value[1].toArray()).toEqual([3,0,2,.22]);
  expect(u.uTjFlow.value[1].x).toBeLessThan(0);
  expect(u.uTjLo.value[1].w).toBe(.36);
  const wind=[0,0,0];
  host.__mojTaijiWind(wind,2.3,.05,2.7,1);
  expect(wind[0]).not.toBe(0);
  tick(2,{byId:{hero:{pos:[6,0,0]}}});
  expect(u.uTjBase.value[3].x).toBeCloseTo(6+Math.SQRT2);
  tick(3);
  expect(u.uTjBase.value.every(b=>!b.w)).toBe(true);
});
it('isolates handedness and shear above the split while keeping the parent motion identical',()=>{
  const root={...fork,shear:0,branches:[{axis:[-.47,0,1]},{axis:[.47,0,1]}]};
  const variant=(shear,chirality)=>({...root,branches:[root.branches[0],{axis:[.47,0,1],shear,chirality}]});
  const run=spec=>{
    const xyz=new Float64Array(spec.dust*3);
    makeWorldTaiji(readWorldTaiji([spec])[0]).write(3.75,null,xyz);
    return xyz;
  };
  const reference=run(root);
  expect(run(variant(0,'right'))).toEqual(reference);
  for (const edited of [run(variant(0,'left')),run(variant(.8,'right'))]) {
    let changed=0;
    for(let i=0;i<edited.length;i+=3) {
      if (i%6===0 || reference[i+2]<1.5) expect(edited[i]).toBe(reference[i]);
      if (edited[i]!==reference[i]) changed++;
    }
    expect(changed).toBeGreaterThan(8);
  }
});
