import {expect,it} from 'vitest';
import {sandHair} from './sand-hair.js';
import {fittedHair} from './groom-guides.js';
import {bakeFibres} from './fibre.js';
const spec={seed:795,age:44};
const roots=new Uint8Array(192*97).fill(180);
it('preserves the fitted styles, closed masses and tapered detail',()=>{
  for(const mode of [0,1,2,3,4,5]){
    const {vertices,indices,massCount,strands}=sandHair(mode,spec,roots,true);
    expect(vertices.every(Number.isFinite)).toBe(true);
    expect(indices.every(id=>id<vertices.length/10)).toBe(true);
    expect(massCount).toBe([3952,6536,6536,3952,3952,0][mode]*3);
    expect(strands>0).toBe(mode!==5);
  }
});
it('routes the long cut to the portrait tile and preserves tied styles',()=>{
  const baked={actor:{spec,mesh:[null,null,roots]},fibres:bakeFibres()};
  const crop={style:'long'},braid={style:'braid'};
  for(const fit of [crop,braid])fittedHair(fit,spec,baked);
  expect(braid.hybrid).toBeUndefined();
  expect(crop.hybrid.mode).toBe(2);
  expect(crop.hybrid.fibres.length).toBe(512*256*2);
  const a=sandHair(2,spec,roots,true,true);
  expect(a.angles.some(x=>x>0)).toBe(true);
  expect(a.angles.some(x=>x<0)).toBe(true);
  expect(a.indices.every(i=>i<a.vertices.length/10)).toBe(true);
});
