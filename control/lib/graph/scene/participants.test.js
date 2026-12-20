import {northReach} from '../../../scripts/north-reach.mjs';
import {expect,it} from 'vitest';
import {webgpuPage} from './webgpu-page.js';
import {mountParticipants,fits} from './participant-world.js';
import {mountMemoryRuntime,mountStride} from '../rupa/material-memory.js';
import {sceneryActors} from '../rupa/actors.js';
import {manifest} from '../../../scripts/world-study-01.mjs';

async function exported(change=()=>{}){
  const m=JSON.parse(JSON.stringify(manifest)); // Saved recipes have independent face corners.
  change(m);
  const {bytes,stats}=await webgpuPage({ref:'threshold01',title:'Study',manifest:m});
  const [values,keys]=JSON.parse(bytes.toString().split(')(...')[1].split(');')[0]);
  const read=file=>Buffer.from(values[new Map(keys).get('packs/World/'+file)],'base64');
  const scene=JSON.parse(read('scene.json'));
  const rows=new Float32Array(Uint8Array.from(read('scene.bin').subarray(scene.vertexBytes+scene.indexBytes)).buffer);
  const world=mountParticipants(scene,rows,mountMemoryRuntime,mountStride,sceneryActors,fits);
  return {world,scene,rows,stats};
}

it.each([true,false])('packs one mesh and distinct body rows, reversed %s',async reverse=>{
  const {world,rows,scene,stats}=await exported(m=>{if(reverse)m.entities.reverse();});
  expect(stats.lights).toBe(2);
  expect(scene.meshes.filter(m=>m.name==='worker:body')).toHaveLength(1);
  expect(world.pilot).toBe('Ash');
  expect(world.people).toHaveLength(2);
  world.step(.5,0,1);
  for(const p of world.people){
    for(const row of [...p.rows,...p.proxyRows]){
      expect(rows[12*row+1]).toBeCloseTo(p.id==='Ash'?-2.425:-3.05);
    }
  }
},30000);

it('uses the moving shutter for clearance and preserves Rupa contacts across LOD and pilot changes',async()=>{
  const {world:w,rows,scene}=await exported();
  const [a,b]=w.people;
  const {gate,radius}=scene.participantWorld;
  w.step(2,0,1);
  expect(a.transform.pos[1]).toBeLessThanOrEqual(gate.box[2]-radius);
  expect(a.transform.pos[1]).toBeGreaterThan(.29);
  const marks=[...w.marks];
  expect(marks.some(m=>m.kind==='wet')).toBe(true);
  expect(w.step(.1,0,1)).toBe(false);
  w.switch();w.swap();
  expect(w.marks).toEqual(marks);
  w.step(1.2,0,1);
  expect(b.transform.pos[1]).toBeCloseTo(-.11);
  expect(new Set(w.marks.map(m=>m.owner)).size).toBe(2);
  w.toggle();w.switch();w.swap();
  w.step(.2,0,1);
  expect(w.gate.clear).toBe(false);
  expect(w.marks.filter(m=>m.owner===marks[0].owner)).toEqual(marks);
  w.step(.5,0,0);
  expect(rows[gate.rows[0]*12+2]).toBeCloseTo(gate.lift);
  w.step(.25,0,1);
  w.toggle();
  expect(w.gate.blocked).toBe(true);
  w.step(1,0,1);
  expect(a.transform.pos[1]).toBeGreaterThan(2);
  expect(w.marks.some(m=>m.y>2)).toBe(true);
  w.toggle();w.step(10,0,0);
  expect(w.gate.z).toBe(0);
  expect(w.marks).toHaveLength(0);
},30000);

it('moves the collision plane with the art and prevents passing through another body',async()=>{
  const {world:w}=await exported(m=>{
    for(const face of m.faces)if(face.group==='shutter')for(const p of face.corners)p[1]+=.5;
    m.entities[1].transform.pos=[-.69,-1,0];
  });
  w.step(4,0,1);
  const [a,b]=w.people;
  expect(b.transform.pos[1]-a.transform.pos[1]).toBeGreaterThanOrEqual(.64);
  w.switch();w.step(2,0,1);
  expect(b.transform.pos[1]).toBeGreaterThan(.79);
  expect(b.transform.pos[1]).toBeLessThan(.84);
},30000);

it('rejects unsupported floor and missing proxy geometry at export',async()=>{
  await expect(exported(m=>{m.participantWorld.bounds[1]=65;})).rejects.toThrow(/support/);
  await expect(exported(m=>{m.participantWorld.proxyGroup='missing';})).rejects.toThrow(/proxy/);
},30000);

const reach=(opts={},edit=()=>{})=>exported(m=>{
  Object.assign(m,northReach({detail:false,...opts}));
  edit(m);
});

it('uses all treads in order and preserves the lower participant and its marks',async()=>{
  const {world:w,rows}=await reach();
  const [a,b]=w.people;
  w.step(2,0,1);
  const marks=w.marks.filter(m=>m.kind==='wet');
  expect(marks.length).toBeGreaterThan(0);
  w.switch();
  const path=new Set();
  for(let i=0;i<240;i++){
    w.step(1/60,0,1);
    path.add(b.support);
  }
  w.step(.30/2.45,0,1); // Remaining 30 cm to the centre of the landing.
  expect([...path]).toEqual(['floor',...Array.from({length:26},(_,i)=>'tread'+i),'landing']);
  w.swap();w.step(4.65/2.45,-1,0);
  expect(b.transform.pos[0]).toBeCloseTo(a.transform.pos[0]);
  expect(b.transform.pos[1]).toBeCloseTo(a.transform.pos[1],6);
  expect(a.transform.pos[2]).toBe(0);
  expect(b.transform.pos[2]).toBe(5);
  for(const row of [...b.rows,...b.proxyRows])expect(rows[12*row+2]).toBe(5);
  expect(w.marks).toEqual(marks);
  w.step(.6,0,-1);
  expect(b.support).toBe('landing');
  w.step(4.65/2.45,1,0);w.step(4.2,0,-1);
  expect(b.support).toBe('floor');
  expect(b.transform.pos[2]).toBe(0);
},60000);

it('uses edited heights, supports two people at one XY and parks a partially raised shutter',async()=>{
  const {world:w,scene,rows}=await reach({rise:4.5,gap:1.4},m=>{
    m.entities.forEach((e,i)=>{e.transform.pos=[0,-1.1,i*4.5];});
  });
  expect(w.people.map(p=>p.support)).toEqual(['floor','landing']);
  w.step(2,0,1);
  expect(w.people[0].transform.pos[1]).toBeLessThan(0);
  expect(w.gate.z).toBe(1.4);
  expect(rows[scene.participantWorld.gate.rows[0]*12+2]).toBeCloseTo(1.4);
  w.toggle();w.step(1,0,0);w.toggle();w.step(1,0,1);
  expect(w.people[0].transform.pos[1]).toBeGreaterThan(0);
},60000);

it('rejects broken joints, impossible steps, unsupported spawns and invalid gate travel',async()=>{
  await expect(reach({steps:15})).rejects.toThrow(/unreachable step/);
  await expect(reach({},m=>{
    for(const f of m.faces)if(f.group==='tread3')f.corners=f.corners.map(([x,y,z])=>[x,y+.05,z]);
  })).rejects.toThrow(/disconnected step/);
  await expect(reach({},m=>{m.entities[1].transform.pos=[0,-4,5];})).rejects.toThrow(/clearance/);
  await expect(reach({gap:12})).rejects.toThrow(/initial gap/);
},60000);

it('rejects walking under a low soffit or through the side of a stair',async()=>{
  const {world:w}=await reach({rise:1.7,steps:12},m=>{m.entities[1].transform.pos=[3,-6,0];});
  w.step(3,0,1);
  expect(w.people[0].transform.pos[1]).toBeLessThan(-2.3);
  w.switch();w.step(2,1,0);
  expect(w.people[1].transform.pos[0]).toBeLessThan(3.5);
  expect(w.people[1].support).toBe('floor');
},60000);
