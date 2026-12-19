// Engine study, not a new renderer. Run from control/ with node scripts/world-study-00.mjs.
// The probes read real handoffs, standalone packs and the Rupa/GeoCube solvers.
// No screen captures, databases on disk or golden files required.
import assert from 'node:assert/strict';
import {registerMojuloLoader} from './register-loader.mjs';
process.env.SQLITE_PATH=':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED='1';
await registerMojuloLoader();

const {webgpuPage}=await import('../lib/graph/scene/webgpu-page.js');
const {resolveHandoff}=await import('../lib/graph/scene/handoff.js');
const {sceneryActors}=await import('../lib/graph/rupa/actors.js');
const {mountStride,mountMemory}=await import('../lib/graph/rupa/material-memory.js');
const {makeSoil}=await import('./webgpu-geocube/soil.mjs');
const {groundContact,contactTypes}=await import('../lib/graph/rupa/ground-contact.js');
const {physicsWind,plantWind}=await import('../lib/graph/rupa/one-wind.js');
const {readGeocube,cubeMatter,GEOCUBE_PRESETS}=await import('../lib/graph/era/geocube.js');

function unpack(bytes){
  const packed=bytes.toString().split(')(...')[1]?.split(');')[0];
  assert(packed,'Expected a standalone GeoCube pack');
  const [values,keys]=JSON.parse(packed);
  const files=new Map(keys);
  const read=key=>Buffer.from(values[files.get('packs/World/'+key)],'base64');
  const scene=JSON.parse(read('scene.json'));
  const bin=read('scene.bin');
  const poses=[];
  for(const d of scene.draws){
    const mesh=scene.meshes[d.mesh];
    if(!mesh.name.includes(':body'))continue;
    for(let i=0;i<d.count;i++){
      const offset=scene.vertexBytes+scene.indexBytes+48*(d.first+i);
      poses.push({mesh:mesh.name,at:[0,4,8].map(k=>bin.readFloatLE(offset+k))});
    }
  }
  return {scene,poses};
}

async function specimen({pilot='walker-A',x=1,y=4,name='walker-A',separate=false,reverse=false}={}){
  const hero={hero:{cast:'male',register:'lowpoly'}};
  const entity=(id,pos,figure)=>({id,pilotable:id===pilot,rule:{type:'walk'},
    body:{type:'figure-rig',figure},transform:{pos:[pos,0,0]}});
  const entities=[entity(name,x,'hero'),entity('walker-B',y,separate?'second':'hero')];
  const sketch={ref:'study00',title:'Two walkers',manifest:{
    kind:'controllable',figures:separate?{hero,second:structuredClone(hero)}:{hero},
    entities:reverse?entities.reverse():entities,
    faces:[{group:'floor',fill:'#81929e',corners:[[-8,-8,0],[8,-8,0],[8,8,0],[-8,8,0]]}]}};
  const {level}=await resolveHandoff(sketch,{what:'level',copies:'list'});
  const markers=level.markers.filter(m=>m.kind==='entity');
  assert.deepEqual(markers.map(m=>m.at),entities.map(e=>e.transform.pos));
  const {bytes,stats}=await webgpuPage(sketch);
  const {scene,poses}=unpack(bytes);
  assert(poses.length,'The diagnostic must recognize at least one body draw');
  return {bytes,summary:{
    markers:markers.map(({name,role,at})=>({name,role,at})),poses,skipped:stats.skipped,
    tracks:scene.performance?.tracks.map(t=>t.figure),spawn:scene.spawn,
    retainedIds:entities.map(e=>e.id).filter(id=>JSON.stringify(scene).includes(id)),
  }};
}

async function placement(){
  const base=await specimen();
  const result={base:base.summary};
  for(const [label,change] of Object.entries({
    renameA:{name:'person-C',pilot:'person-C'},moveA:{x:2},moveB:{y:6},
    switchPilot:{pilot:'walker-B'},reverse:{reverse:true},differentKeys:{separate:true}
  })){
    const other=await specimen(change);
    result[label]={samePage:base.bytes.equals(other.bytes),...other.summary};
  }
  return result;
}

function crossing(steps,airborne=false){
  // Hold camera fixed. Two independent bodies cross adjacent strips, one wet, one dry.
  const actor=(id,y)=>({id,body:{type:'figure-rig',figure:'shared'},
    grounded:true,rule:{type:'walk',eye:1.6},transform:{pos:[0,y,1.6]}});
  const a=actor('a',0), b=actor('b',2);
  const world={pilotId:'a',byId:{a,b},entities:[a,b],rupa:{pools:[{min:[0,-1,-1],max:[1,1,.18]}]}};
  const native=mountMemory(mountStride);
  // Diagnostic injection only. These separate soil instances isolate the input
  // trajectories. They are NOT a shared field or an existing actor adapter.
  const control=makeSoil(),probes=new Map([[a,makeSoil()],[b,makeSoil()]]);
  const ground=(x,y)=>({water:x<=1&&Math.abs(y)<1,soft:0,clay:0});
  for(let i=0;i<=steps;i++){
    const dt=i?1/steps:0;
    a.transform.pos[0]=b.transform.pos[0]=3*i/steps;
    a.grounded=!airborne;
    world.entities.reverse();
    native.tick(i/steps,world);
    control.tick(dt);
    control.walk(null,dt,ground);
    for(const {body,feet,grounded} of sceneryActors(world)){
      const soil=probes.get(body);
      soil.tick(dt);
      soil.walk(grounded?feet:null,dt,ground);
    }
  }
  const centres=marks=>marks.map(m=>[+m.x.toFixed(4),+m.y.toFixed(4)]);
  const wet=centres(native.marks.filter(m=>m.kind==='wet'));
  const injected=centres(probes.get(a).marks);
  assert.deepEqual(injected,wet);
  assert.equal(control.marks.length,0);
  assert.equal(probes.get(b).marks.length,0);
  assert.equal(airborne?wet.length===0:wet.length>0,true);
  return {steps,airborne,wet,injected,dryActor:probes.get(b).marks.length,stationaryObserver:control.marks.length};
}

function matter(){
  const samples={};
  for(const kind of contactTypes){
    const patch=groundContact(kind);
    const [heel,toe]=patch.land();
    for(let i=0;i<60;i++)patch.step();
    assert(patch.conserved());
    samples[kind]={heel,toe,conserved:true};
  }
  const from=Object.keys(GEOCUBE_PRESETS).find(key=>GEOCUBE_PRESETS[key].inside.bones==='gothic-stone');
  const wall=matter=>cubeMatter(readGeocube({from,matter})).wall;
  const inferred=wall({}),explicit=wall({wall:'concrete'});
  assert.equal(inferred.matter,'stone');
  assert.equal(explicit.matter,'concrete');
  const wind={speed:5,dir:1.1,seed:9};
  const air=physicsWind(wind),plant=plantWind(air);
  assert(Math.abs(plant.speed-wind.speed)<1e-6);
  return {samples,from,inferred,explicit,wind:{at2:wind.speed,at10:air.speed,back:plant.speed}};
}

// Does changing who is nearby affect a second walker?
// Move the focus only. The second body takes the exact same wet-to-dry path.
function relevance(far){
  const pilot={grounded:true,transform:{pos:[0,2,0]}};
  const walker={grounded:true,transform:{pos:[0,0,0]}};
  const world={pilotId:'p',byId:{p:pilot},entities:[pilot,walker],
    rupa:{pools:[{min:[-.1,-1,-1],max:[1,1,.18]}]}};
  const memory=mountMemory(mountStride);
  const selected=[];
  for(let i=0;i<=10;i++){
    walker.transform.pos[0]=.3*i;
    pilot.transform.pos[1]=i===5?far:2;
    selected.push(sceneryActors(world).some(a=>a.body===walker));
    memory.tick(i/10,world);
  }
  return {focusY:far,selectedAtStepFive:selected[5],
    wetXs:memory.marks.filter(m=>m.kind==='wet').map(m=>+m.x.toFixed(3))};
}

async function fieldWithCast(){
  const {heroFigure}=await import('../lib/graph/worlds/world-scene.js');
  const figure=await heroFigure('visitor',{hero:{cast:'male',register:'lowpoly'}},{lit:true,pilot:true});
  const cube={from:'valley-morning',environment:{surfaceMemory:true},outside:{water:{river:{width:5.6,side:'open'}}}};
  const sketch={ref:'shore',title:'Shore',manifest:{kind:'geocube',cube,show:'path',seed:41}};
  const {bytes,stats}=await webgpuPage(sketch,{extraFigures:{visitor:figure},
    cast:{mesh:{visitor:{at:[1,2,3],clip:'idle'}}}});
  const {scene,poses}=unpack(bytes);
  assert(scene.field && scene.performance?.tracks.some(t=>t.figure==='visitor'));
  return {route:'webgpuPage with explicit extraFigures and cast',terrain:stats.terrain,
    poses,skipped:stats.skipped,tracks:scene.performance.tracks.map(t=>t.figure),
    grounds:scene.field.grounds.map(g=>g.id),hasEntityTable:!!scene.entities};
}

const coarse=crossing(10),fine=crossing(60);
assert.deepEqual(coarse.wet,fine.wet);
const report={crossing:[coarse,fine,crossing(60,true)],matter:matter(),relevance:[relevance(23),relevance(25)],
  placement:await placement(),fieldWithCast:await fieldWithCast()};
console.log(JSON.stringify(report,null,2));
