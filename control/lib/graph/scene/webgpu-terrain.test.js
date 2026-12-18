process.env.SQLITE_PATH = ":memory:";
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = "1";
import {it,expect} from 'vitest';
import {dressField,fordChannels} from './webgpu-terrain.js';
import {webgpuPage} from './webgpu-page.js';
import {resolveHandoff} from './handoff.js';

it('keeps banks near the channel, clears grass and respects elevated shelves',()=>{
  const f={nx:3,ny:2,dx:1,x0:0,y0:0,z0:0,z1:4,heights:[0,0,0,65535,0,0],grass:{cover:new Uint8Array(6).fill(255)},weights:{},grounds:[]};
  dressField(f,{layers:{}},[{form:'river',half:.5,line:[[0,0,0],[0,1,0]]}]);
  const wet=Buffer.from(f.dressing.shore,'base64');
  expect([...wet]).toEqual([153,92,0,0,92,0]);
  expect([...f.grass.cover]).toEqual([0,102,255,255,102,255]);
});
it('does not request a field on a stage without layered ground',async()=>{
  const scene={ref:'stage',title:'Stage',manifest:{kind:'stage',kit:'gothic-stone',dress:false,program:{use:'crypt',seed:1}}};
  expect((await resolveHandoff(scene,{preferField:true})).field).toBeUndefined();
},120000);
it('embeds the complete field, dirt layers and river masks for a GeoCube',async()=>{
  const cube={from:'valley-morning',outside:{water:{river:{width:5.6,side:'open'}}},biocube:{from:'forest',flora:{moss:.65}}};
  const page=await webgpuPage({title:'Shore',ref:'shore',manifest:{kind:'geocube',cube,show:'path',seed:41}});
  expect(page.stats.terrain.rivers).toBe(1);
  const html=page.bytes.toString();
  const [values,keys]=JSON.parse(html.split(')(...')[1].split(');')[0]);
  const read=key=>Buffer.from(values[new Map(keys).get('packs/World/'+key)],'base64');
  const {field,meshes}=JSON.parse(read('scene.json'));
  expect(meshes.some(m=>m.name==='form:sea')).toBe(false);
  expect(meshes.some(m=>m.name==='water')).toBe(true);
  expect(meshes.some(m=>m.name==="water:ford")).toBe(false);
  expect(field.dressing.motion.mouths).toHaveLength(1);
  expect(field.dressing.fords).toHaveLength(1);
  expect(field.dressing.moss).toBe(.65);
  for(const id of ['path','clay','rock','scree'])expect(field.grounds.some(g=>g.id===id)).toBe(true);
  for(const g of field.grounds)for(const k of ['weights','base','normal','orm'])expect(read(g[k]).length).toBeGreaterThan(0);
  for(const k of ['trail','shore']){
    const mask=Buffer.from(field.dressing[k],'base64');
    expect(mask.length).toBe(field.nx*field.ny);
    expect(new Set(mask).size).toBeGreaterThan(2);
  }
},240000);

it('keeps a ford on the trail and ends its surface inside a receiving river',()=>{
  const strip=x=>({water:true,ford:true,corners:[[x,0,1],[x+1,0,1],[x+1,2,1],[x,2,1]]});
  const other={water:true,group:'trail:water'};
  const payload={faces:[other,strip(0),strip(1),strip(2)]};
  const [ford]=fordChannels(payload,[{form:'river',line:[[1.5,2,.5],[1.5,0,.5]]}]);
  expect(payload.faces).toHaveLength(3);
  expect(payload.faces[0]).toEqual({water:true,group:'trail:water'});
  expect(ford.line).toEqual([[0,1,1],[1,1,.72],[1.5,1,expect.closeTo(.44,8)]]);
  expect(payload.faces[2].corners[2]).toEqual([1.5,2,expect.closeTo(.44,8)]);
  const [alone]=fordChannels({faces:[strip(0)]});
  expect(alone.line).toEqual([[0,1,1],[1,1,1]]);
  const f={nx:2,ny:2,dx:1,x0:0,y0:0,z0:0,z1:1,heights:[0,0,0,0],grass:{cover:new Uint8Array(4).fill(255)}};
  dressField(f,{layers:{}},[alone]);
  expect(f.dressing.fords).toEqual([[1,1]]);
  expect([...Buffer.from(f.dressing.shore,'base64')]).toEqual([153,153,255,255]);
  expect([...f.grass.cover]).toEqual([0,0,0,0]);
});

it('bakes distinct, finite Vayo responses and keeps dry fields free of wake data',async()=>{
  const {channelMotion}=await import('./webgpu-current.js');
  expect(channelMotion([])).toBeUndefined();
  const m=channelMotion([{form:'river',line:[[2,1,1],[1,0,0]],fall:.03,length:1}]);
  expect(m.speed).toBeCloseTo(3.8);
  for(const w of [m.step,m.burst]){
    const a=Buffer.from(w.data,'base64');
    expect(a.length).toBe(w.bins*w.frames*2);
    expect(a.subarray(-w.bins*2).every(v=>v===0)).toBe(true);
    for(const ch of [0,1])expect(a.some((v,i)=>i%2===ch&&v!==0)).toBe(true);
  }
  expect(m.step.reach).toBeLessThan(m.burst.reach);
});

it('welds every mouth edge to the receiving ribbon and leaves a separate pool untouched',async()=>{
  const {joinWater}=await import('./water-join.js');
  const river={water:true,group:'water',corners:[[4,0,0],[6,0,0],[7,4,1],[5,4,1]]};
  const ford={water:true,ford:true,corners:[[0,1,1],[5,1,1],[5,3,1],[0,3,1]]};
  const pool={water:true,group:'pool',corners:[]};
  const payload={faces:[river,ford,pool]};
  const field={nx:12,ny:10,x0:0,y0:0,dx:.5,z0:-2,z1:2,heights:new Uint16Array(120).fill(40000)};
  const channels=[{half:1,line:[[0,2,1],[2,2,1],[5,2,1]]}];
  expect(joinWater(payload,field,channels)).toEqual([[0,4.5,2,1]]);
  expect(payload.faces).toContain(pool);
  expect(channels[0].line.at(-1)).toEqual([4.5,2,.5]);
  for(const y of [1,2]){
    const edge=payload.faces.filter(f=>[y,y+1].every(v=>f.corners.some(([x,b,z])=>x===4+v/4&&b===v&&z===v/4)));
    expect(edge).toHaveLength(2);
  }
  expect(field.heights[0]).toBe(40000);
});
