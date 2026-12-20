import {it,expect} from 'vitest';
import {resolveView,visibilityProbe} from './webgpu-adaptive.js';
import {webgpuPage} from './webgpu-page.js';
import {reachMatter} from '../../../scripts/north-reach-matter.mjs';

const samples=(scale,sky=0)=>[0,1,2,3].map(i=>i===3?
  {scale:0,hits:Math.round(sky*5000),coverage:sky}:{scale,hits:20,coverage:.1});

it('resolves each role separately, including a vista with no physical depth',()=>{
  expect(resolveView(samples(.13,.08))).toEqual({form:[1,0,1,1],capture:[1,2,2,1]});
  expect(resolveView(samples(.03,.25))).toEqual({form:[0,0,0,1],capture:[0,0,0,2]});
  const blocked=samples(.25);
  blocked[0].hits=0;
  expect(resolveView(blocked)).toEqual({form:[0,1,1,0],capture:[0,2,2,0]});
});

it('keeps form and light stable near a boundary until a cut or a decisive change',()=>{
  const near=resolveView(samples(.3,.2)),far=resolveView(samples(.01,0));
  const edge=samples(.091,.064);
  expect(resolveView(edge,near).form[0]).toBe(1);
  expect(resolveView(edge,far).form[0]).toBe(0);
  expect(resolveView(edge).form[0]).toBe(0);
  expect(resolveView(edge,near).form[3]).toBe(1);
  expect(resolveView(samples(.13),near).capture[0]).toBe(2);
  expect(resolveView(samples(.13),far).capture[0]).toBe(1);
  expect(resolveView(samples(.3,.2),far)).toEqual(near);
});

it('measures occlusion, pose, distance and lens against immutable packed triangles',()=>{
  const data=new ArrayBuffer(3*28+12);
  const vertices=new Float32Array(data,0,21);
  [[-1,0,-1],[1,0,-1],[0,0,1]].forEach((p,i)=>vertices.set(p,7*i));
  new Uint32Array(data,84).set([0,1,2]);
  const scene={vertexBytes:84,indexBytes:12,
    draws:[0,1].map(first=>({mesh:first,first,count:1})),
    meshes:[0,1].map(material=>({vertices:3,baseVertex:0,firstIndex:0,indexCount:3,material}))};
  const rows=new Float32Array([0,4,0,0,0,0,0,1,1,1,1,0,0,2,0,0,0,0,0,1,1,1,1,0]);
  const view={eye:[0,0,0],r:[1,0,0],up:[0,0,1],f:[0,1,0],t:1,aspect:1};
  const before=data.slice(0),pose=rows.slice();
  const probe=visibilityProbe(scene,data,[0,1]);
  const a=probe(view,rows,null,new Set());
  expect(a[0].hits).toBe(0);
  expect(a[1].depth).toBeCloseTo(2);
  const b=probe(view,rows,null,new Set([1]));
  expect(b[0].depth).toBeCloseTo(4);
  expect(b[0].hits).toBeLessThan(a[1].hits);
  expect(probe({...view,t:.5},rows,null,new Set([1]))[0].scale).toBeCloseTo(a[1].scale);
  expect(rows).toEqual(pose);
  expect(new Uint8Array(data)).toEqual(new Uint8Array(before));
  rows[13]=-2;
  expect(probe(view,rows,null,new Set())[0].hits).toBe(b[0].hits);
  // A triangle spanning the near plane still contributes visible samples.
  rows[13]=.2;rows[16]=Math.sin(.35);rows[19]=Math.cos(.35);
  expect(probe(view,rows,null,new Set())[1].hits).toBeGreaterThan(0);
});

it('keeps the 02J payload identical and only installs automatic selection on request',async()=>{
  const manifest=reachMatter(),walk=manifest.participantWorld;
  walk.independentStudy=walk.depictionStudy=true;
  walk.roleDepiction={props:['iron','lamps','rim','shutter'],axes:true};
  const page=async()=>(await webgpuPage({ref:'study02',title:'Study',manifest})).bytes.toString();
  const before=await page();
  walk.roleDepiction.adaptive=true;
  const after=await page();
  const pack=s=>s.split(')(...')[1].split(');')[0];
  expect(pack(after).length).toBeGreaterThan(10000);
  expect(pack(after)===pack(before)).toBe(true);
  expect(before).not.toContain('const measureView=');
  expect(after).toContain('const measureView=');
  expect(after).toContain('adaptView({eye,f,r,up,t,aspect:asp}');
},60000);
