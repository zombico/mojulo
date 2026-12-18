import { it, expect } from 'vitest';
import * as T from '../../../public/vendor/three/three.core.min.js';
import { findEffects, resolveEffect, inventory } from './index.js';
import { effectRequest } from './cues.js';
import { phaseAtCast } from './phase.js';
import { lowerPlay } from '../playscape/ui/direction.js';
import { composeLive } from '../worlds/controllable/compose.js';
import { momentKinds, momentScript } from '../scene/channels/moment-channel.js';
import { beamScript } from '../scene/channels/beam-channel.js';
import { BEAMS, beamLanding, strandPoints } from '../playscape/elements/beams.js';
import { JUICE_LOOK_IDS, JUICE_FLAVOR_IDS } from '../scene/juice-style.js';

function play(then) {
  const entities = ['hero','foe'].map((id,i)=>({id,rule:{type:i?'static':'walk'},transform:{pos:[i*8,0,0]},
    body:{type:'mesh',shape:'box',size:[.6,.6,1.7],collide:{a:.35,c:.85}}}));
  const play = {cues:[{id:'go',when:{start:true},then}]};
  const events = lowerPlay({entities,play},{player:'hero'});
  return {entities,ops:events.reactions.filter(r=>r.do==='ctrl')};
}
it('resolves each recipe through the native tables and validates every cue with the play compiler',()=>{
  expect(inventory().beam).toContain('braid');
  for(const {id:recipe,family} of effectRequest({}).recipes){
    for(const look of JUICE_LOOK_IDS) for(const flavor of JUICE_FLAVOR_IDS){
      const style={look,flavor};
      const a=resolveEffect(recipe,{style,event:2}), b=resolveEffect(recipe,{style,event:3});
      expect(a.layers.map(l=>l.spec)).toEqual(b.layers.map(l=>l.spec));
      expect(a.identity).toBe(b.identity);
      expect(a.accents).not.toEqual(b.accents);
      if(a.element) expect(a.sound.cast && a.sound.land).toBeTruthy();
    }
    const request={recipe,who:'hero',event:2,...(family==='attack'?{to:'foe'}:{})};
    const {bindings}=effectRequest(request);
    expect(effectRequest(request).bindings).toEqual(bindings);
    for(const {then} of bindings)expect(play(then).ops.length).toBeGreaterThan(0);
  }
});
it('rejects unknown facets and incompatible substitutions, and isolates overrides',()=>{
  const id='solar-invocation';
  expect(findEffects({family:'summon',element:'light'}).map(r=>r.id)).toContain(id);
  expect(()=>findEffects({damage:50})).toThrow();
  expect(()=>resolveEffect(id,{replace:{after:'braid'}})).toThrow();
  expect(()=>effectRequest({recipe:id,who:'hero',duration:Infinity})).toThrow();
  expect(()=>effectRequest({recipe:'azure-helix',who:'hero'})).toThrow();
  expect(()=>play({beam:{who:'hero',to:'foe',is:'braid',visualSeed:-1}})).toThrow();
  const a=resolveEffect(id), b=resolveEffect(id,{replace:{after:'twinkle'}});
  expect(a.layers.slice(0,-1)).toEqual(b.layers.slice(0,-1));
  expect(a.layers.at(-1).seed).not.toBe(b.layers.at(-1).seed);
});
it('runs repeated casts on the world clock with stable impact, opposite strands and different paths',()=>{
  const request={recipe:'azure-helix',who:'hero',to:'foe',event:17};
  const {entities,ops}=play(effectRequest(request).bindings[0].then);
  const cw=composeLive(), world=cw.createWorld({entities});
  const cast=t=>{world.time=t;cw.castOps(world,ops);return world.moments.find(m=>m.is==='beam'&&m.t0===t)};
  const a=cast(1),b=cast(3);
  expect(a.hit-a.t0).toBeCloseTo(b.hit-b.t0);
  expect(a.hurt).toBeUndefined();
  expect(beamLanding(a.spec)).toEqual(beamLanding(BEAMS.braid));
  const path=m=>strandPoints(phaseAtCast(m.spec,m.t0).strands[0],m.from,m.to,.68,0,48).spine;
  expect(path(a)).not.toEqual(path(b));
  expect(path(a)).toEqual(path(JSON.parse(JSON.stringify(a))));
  const [x,y]=phaseAtCast(a.spec,1).strands;
  expect(y.phase-x.phase).toBeCloseTo(.5);
  expect(BEAMS.braid.visualSeed).toBeUndefined();
  expect(beamScript([BEAMS.braid])).not.toContain('__bmPhase');
  const src=beamScript([a.spec]);
  expect(src).toContain('__bmPhase(M.spec, M.t0)');
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  camera.position.set(0,-5,2);
  const ctx=new Proxy({},{get:()=>()=>({addColorStop(){}})});
  const document={createElement:()=>({getContext:()=>ctx})};
  const host={__mojCtrl:{world:{time:1.68,moments:[a]}}};
  const step=Function('THREE','scene','camera','window','document',src+';return __stepBeams')(T,scene,camera,host,document);
  step();
  expect(host.__mojBeams.live()).toHaveLength(1);
  expect(scene.children.length).toBeGreaterThan(0);
  host.__mojCtrl.world.time=12;step();
  expect(scene.children).toHaveLength(0);
});

it('plays the full solar cue at the original feet, varies on recast and cleans up on expiry and rewind',()=>{
  const bind=event=>effectRequest({recipe:'solar-invocation',who:'hero',event}).spectacle.then;
  expect(bind(1)).not.toEqual(bind(2));
  expect(()=>play({puff:{who:'hero',is:'radiance',solarSeed:-1}})).toThrow();
  const {entities,ops}=play(bind(1));
  const kinds=momentKinds({reactions:ops});
  expect(kinds).toEqual(['solar']);
  expect(momentScript(['radiance'])).not.toContain('solarChannel');
  const cw=composeLive(),world=cw.createWorld({entities});
  const scene=new T.Scene(), doc={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})};
  const step=new Function('THREE','scene','document','window',momentScript(kinds)+';return __stepMoments;')(T,scene,doc,{__mojCtrl:{world}});
  world.time=1;cw.castOps(world,ops);
  const sample=t=>{
    world.time=t;step();
    return scene.children.map(root=>{
      const strip=root.children.at(-1).geometry.attributes.position.array;
      expect(strip.every(Number.isFinite)).toBe(true);
      return Array.from(strip.slice(0,6));
    });
  };
  const a=sample(4);
  expect(a).toHaveLength(1);
  expect(scene.children[0].position.x).toBe(world.moments[0].at[0]);
  cw.castOps(world,ops);
  const b=sample(7);
  expect(b).toHaveLength(2);
  expect(b[1]).not.toEqual(a[0]);
  expect(sample(8)).toHaveLength(1);
  expect(sample(11)).toHaveLength(0);
  expect(sample(4)[0]).toEqual(a[0]);
  expect(sample(0)).toHaveLength(0);
});

it('traces the seal in stages, makes space for the reveal and leaves an afterglow',()=>{
  const scene=new T.Scene();
  const document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})};
  const world={moments:[{spec:{solarSeed:0,dur:7},is:'radiance',at:[0,0,0],t0:0}]};
  const tick=new Function('THREE','scene','document','window',momentScript(['solar'])+';return __stepMoments;')(T,scene,document,{__mojCtrl:{world}});
  function at(t){
    world.time=t;tick();
    const meshes=scene.children[0].children;
    const arcs=meshes.filter(m=>m.geometry.type==='RingGeometry'&&m.material.map);
    const shafts=meshes.filter(m=>m.name==='solar-shaft'&&m.visible);
    const ribbons=meshes.filter(m=>m.geometry.parameters.widthSegments===160&&m.visible);
    return {ink:arcs.map(m=>m.geometry.drawRange.count),brightness:arcs[0].material.opacity,
      shafts:shafts.length,ribbons:ribbons.length};
  }
  expect(at(.33).ink).toEqual([expect.any(Number),0,0]);
  expect(at(.33).ink[0]).toBeGreaterThan(0);
  expect(at(1.47).ribbons).toBe(1);
  expect(at(2.5).brightness).toBeLessThan(at(2).brightness);
  expect(at(2.5).shafts).toBe(0);
  const reveal=at(2.68);
  expect(reveal.shafts).toBeGreaterThan(0);
  expect(reveal.shafts).toBeLessThan(at(3.8).shafts);
  expect(at(4).ribbons).toBe(8);
  expect(at(6.5)).toMatchObject({shafts:0,ribbons:0,ink:[expect.any(Number),expect.any(Number),0]});
  expect(at(6.5).ink[0]).toBeGreaterThan(0);
  expect(at(2.68)).toEqual(reveal);
});

it('diffuses solar light without moving the trigger and reuses maps across isolated casts',()=>{
  const bind=fineness=>effectRequest({recipe:'solar-invocation',who:'hero',event:7,fineness}).spectacle;
  expect(bind(0).reveal).toBe(bind(1).reveal);
  expect(bind(0).then.puff.solarSeed).toBe(bind(1).then.puff.solarSeed);
  for(const f of [-1,1.1,null,NaN,'1']) expect(()=>bind(f)).toThrow();
  expect(()=>play({puff:{who:'hero',is:'radiance',fineness:1}})).toThrow();
  expect(()=>effectRequest({recipe:'azure-helix',fineness:1})).toThrow();
  let created=0,disposed=0;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const doc={createElement:()=>{created++;return {getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})}}};
  const world={time:0,moments:[]};
  const step=new Function('THREE','scene','document','window','camera',momentScript(['solar'])+';return __stepMoments;')(T,scene,doc,{__mojCtrl:{world}},camera);
  created=0; // Exclude the shared moment glyphs initialized at page load.
  const cast=(f,t0)=>{
    const spec=play(bind(f).then).ops[0].spec;
    expect(spec.fineness).toBe(f);
    world.moments=[{is:'radiance',spec,t0,at:[0,0,0]}];world.time=t0+3.9;step();
    return scene.children[0].children.filter(o=>o.name==='solar-shaft');
  };
  const a=cast(0,0);expect(a).toHaveLength(4);
  expect(created).toBe(5);
  a[0].material.map.addEventListener('dispose',()=>disposed++);
  world.time=7;step();expect(scene.children).toHaveLength(0);
  camera.position.set(4,0,2);
  const b=cast(1,8);
  expect(b[0].rotation.z).toBeCloseTo(Math.PI/2);
  expect(b[0].scale.x).toBeGreaterThan(a[0].scale.x);
  expect(b[0].material.opacity).toBeLessThan(a[0].material.opacity);
  expect(created).toBe(5);
  world.time=30;step();expect(disposed).toBe(1);
  cast(.8,32);expect(created).toBe(10);
});

it('keeps the folded leaves in one batch with deterministic individual flight',()=>{
  const scene=new T.Scene();
  const doc={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})};
  const world={moments:[{spec:{solarSeed:42,dur:7},is:'radiance',at:[0,0,0],t0:0}]};
  const step=new Function('THREE','scene','document','window',momentScript(['solar'])+';return __stepMoments;')(T,scene,doc,{__mojCtrl:{world}});
  const sample=t=>{
    world.time=t;step();
    const leaves=scene.getObjectByName('solar-feathers');
    return Array.from(leaves.instanceMatrix.array);
  };
  const a=sample(3.5),leaves=scene.getObjectByName('solar-feathers');
  expect(leaves.isInstancedMesh).toBe(true);
  expect(leaves.count).toBe(23);
  expect(a.every(Number.isFinite)).toBe(true);
  const p=leaves.geometry.attributes.position;
  expect(p.getX(0)).toBeCloseTo(p.getX(2));
  expect(p.getZ(25)).toBeGreaterThan(p.getZ(24));
  expect(a).not.toEqual(sample(4.1));
  expect(a).toEqual(sample(3.5));
  world.moments[0].spec.solarSeed=43;
  expect(a).not.toEqual(sample(3.5));
  world.time=7;step();expect(scene.children).toHaveLength(0);
});

it('plays the independent strokes through the world with stagger, replay and disposal',()=>{
  const {swirls}=effectRequest({});
  expect(swirls).toEqual(['flick','ward','ascent']);
  const scene=new T.Scene(),doc={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})};
  for(const swirl of swirls){
    const {bindings,duration}=effectRequest({swirl,who:'hero',seed:8});
    const {entities,ops}=play(bindings[0].then);
    expect(momentKinds({reactions:ops})).toEqual(['swirl']);
    const src=momentScript(['swirl']);
    expect(src).not.toContain('solarChannel');
    const cw=composeLive(),world=cw.createWorld({entities});
    world.time=0;cw.castOps(world,ops);
    const tick=new Function('THREE','scene','document','window',src+';return __stepMoments;')(T,scene,doc,{__mojCtrl:{world}});
    const sample=t=>{
      world.time=t;tick();
      return scene.children.flatMap(group=>group.children.filter(m=>m.visible).map(m=>Array.from(m.geometry.attributes.position.array)));
    };
    const first=sample(.09);
    expect(first).toHaveLength(1);
    expect(first[0].every(Number.isFinite)).toBe(true);
    if(swirl==='ward')expect(sample(.55)).toHaveLength(3);
    expect(sample(.13)).not.toEqual(first);
    expect(sample(.09)).toEqual(first);
    expect(sample(duration)).toHaveLength(0);
    expect(scene.children).toHaveLength(0);
  }
});
it('validates swirl scores and isolates layer edits',()=>{
  const get=layers=>effectRequest({swirl:'ward',layers,seed:12}).plan;
  const a=get(),b=get(a.swirl.layers);
  expect(a).toEqual(b);
  expect(get([{draw:.2,hold:.1,fade:.4},{delay:1,draw:.4,hold:.1,fade:.2}]).dur).toBeCloseTo(1.7);
  for(const layers of [[],Array(13).fill({}),[null],[{opacity:2}],[{draw:0}],[{fade:NaN}],[{color:'url(#id)'}],[{delay:30,draw:30}],[{spinSpeed:3}]]){
    expect(()=>get(layers)).toThrow();
  }
  expect(()=>effectRequest({swirl:'ward',seed:-1})).toThrow();
});
