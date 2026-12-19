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
