import {it,expect} from 'vitest';
import {resolveAxes,reduceForm} from './webgpu-axes.js';
import {webgpuPage} from './webgpu-page.js';
import {reachMatter} from '../../../scripts/north-reach-matter.mjs';

it('resolves form and light separately in depiction order and fails closed',()=>{
  expect(resolveAxes(true)).toEqual({form:[1,1,1,1],capture:[2,2,2,2]});
  expect(resolveAxes({room:{form:'coarse'},props:{light:'diffuse'},vista:{form:'coarse',light:'key'}}))
    .toEqual({form:[1,1,0,0],capture:[2,1,2,0]});
  for(const spec of [{cast:{form:'key'}},{sky:{}},{vista:{light:'bright'}},{props:{style:'fine'}},[]])
    expect(()=>resolveAxes(spec)).toThrow();
});

it('keeps tray boundaries, existing sample points and packed data intact',()=>{
  const rows=[],triangles=[];
  for(let y=0;y<32;y++)for(let x=0;x<48;x++){
    rows.push(-2.9375+x/8,-.9375-y/8,0,0,0,0,0);
    const i=y*48+x;
    if(x<47&&y<31)triangles.push(i,i+1,i+48,i+48,i+1,i+49);
  }
  const v=new Float32Array(rows),ix=new Uint32Array(triangles);
  const reduced=reduceForm('tray-water',v,ix);
  expect([...v]).toEqual(rows);
  expect([...ix]).toEqual(triangles);
  expect(reduced.indices.length).toEqual(12*8*6);
  const seen=new Set();
  for(const i of reduced.indices){
    const x=(reduced.vertices[i*7]+2.9375)*8,y=(-.9375-reduced.vertices[i*7+1])*8;
    if(!Number.isInteger(x)||!Number.isInteger(y))throw Error('Off grid');
    seen.add(x+','+y);
  }
  for(const k of ['0,0','47,0','0,31','47,31'])expect(seen.has(k)).toBe(true);
  expect(seen.size).toEqual(13*9);
  expect(reduceForm('shutter',v,ix)).toBeUndefined();
});

it('exports role axes without repacking the world or enabling them for 02I',async()=>{
  const manifest=reachMatter(),walk=manifest.participantWorld;
  walk.independentStudy=walk.depictionStudy=true;
  walk.roleDepiction={props:['iron','lamps','rim','shutter']};
  const page=async()=>(await webgpuPage({ref:'study02',title:'Study',manifest})).bytes.toString();
  const before=await page();
  walk.roleDepiction.axes={cast:{light:'key'},props:{form:'coarse'}};
  const after=await page();
  const pack=s=>s.split(')(...')[1].split(');')[0];
  expect(pack(after).length).toBeGreaterThan(10000);
  expect(pack(after)===pack(before)).toBe(true);
  expect(before).not.toContain('const setForms=');
  expect(after).toContain('const setForms=');
  expect(after).toContain('"form":[1,0,1,1],"capture":[0,2,2,2]');
  expect(after).toContain('u.capture[u32(mat.plane.x)]');
  expect(after).toContain('fn coastView(');
},60000);
