import { it,expect } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { packCast, sampleSkin, sampleGrains, smoothCorners } from './webgpu-cast.js';

it('interpolates a joint around the short arc and holds a cue without wrapping',()=>{
  const track={duration:1,joints:[{rest:{},keys:[
    {path:'rotation',times:[0,1],values:[0,0,0,1, 0,0,-Math.SQRT1_2,-Math.SQRT1_2]},
    {path:'translation',times:[0,1],values:[0,0,0, 1,0,0]},
  ]}]};
  const p=new Float32Array(16);
  sampleSkin(track,.5,p);
  expect(p[0]).toBeCloseTo(Math.SQRT1_2);
  expect(p[1]).toBeCloseTo(Math.SQRT1_2);
  expect(p[12]).toBeCloseTo(.5);
  sampleSkin(track,1,p);
  expect(p[12]).toBe(0);
  track.cues=[[0,0],[2,1],[3,1],[5,0]];
  sampleSkin(track,2.25,p);
  expect(p[12]).toBe(1);
  sampleSkin(track,0,p);
  expect(p[12]).toBe(0);
});

it('retains emission and the original mold when thinning a grain cell',()=>{
  const b=Buffer.alloc(32);
  b.writeInt16LE(32,16);b[31]=255;
  const lod=sampleGrains(b,12);
  expect(lod.length).toBe(16);
  expect(lod[15]).toBe(255);
  expect(lod[9]).toBeGreaterThan(0);
  expect(b[25]).toBe(0);
  expect(sampleGrains(b)).toBe(b);
});

it('rebases each mesh palette independently and reuses the same mold on two mounts',()=>{
  const dir=mkdtempSync(join(tmpdir(),'cast-test-'));
  try{
    const bytes=Buffer.alloc(16);
    const actor={assets:{arm:bytes.toString('base64')},rig:[{id:'L',part:'arm'},{id:'R',part:'arm'}]};
    const sand=[{actor,action:'Watch',at:[0,0,0]}];
    const skins=new Map(['a','b'].map(figure=>[figure,{figure,track:{joints:[{},{}],duration:1},blocks:[new Float32Array(16)]}]));
    const show=packCast(dir,{sand},skins);
    expect(show.count).toBe(4);
    expect(show.sand[0].draws.map(d=>d.offset)).toEqual([0,0]);
    expect(readFileSync(join(dir,'grains.bin'))).toHaveLength(16);
    const data=readFileSync(join(dir,'skin.bin'));
    expect(data.readFloatLE(32)).toBe(0);
    expect(data.readFloatLE(96)).toBe(2);
    expect(skins.get('b').blocks[0][8]).toBe(0);
    expect(()=>packCast(dir,{sand:[{...sand[0],action:'missing'}]},new Map())).toThrow(/action/);
  }finally{rmSync(dir,{recursive:true,force:true})}
});

it('softens duplicated UV corners without crossing a hard crease',()=>{
  const p=new Float32Array([0,0,0, 0,0,0, 0,0,0, 1,0,0]);
  const n=new Float32Array([1,0,0, .8,.6,0, 0,0,1, 1,0,0]);
  smoothCorners(p,n);
  expect(n[0]).toBeCloseTo(3/Math.sqrt(10));
  expect(n[1]).toBeCloseTo(1/Math.sqrt(10));
  expect(n.slice(0,3)).toEqual(n.slice(3,6));
  expect([...n.slice(6)]).toEqual([0,0,1,1,0,0]);
});
