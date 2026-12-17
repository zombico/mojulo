import {it,expect} from 'vitest';
import {woodMaps,timbers} from './bark-material.js';

it('keeps each bark layer identical when requested alone',()=>{
  const all=woodMaps(timbers,true,64);
  const size=64*64*4;
  expect(all.pixels.length).toBe(8*size);
  for(const [index,name] of timbers.entries()){
    const one=woodMaps([name],false,64);
    expect(one.pixels).toEqual(all.pixels.slice(index*size,(index+1)*size));
    expect(one.pixels).not.toEqual(all.pixels.slice((4+index)*size,(5+index)*size));
  }
});
it('allocates one shared 256 KiB oak layer for the meadow',()=>{
  expect(woodMaps(['oak'],false).pixels.byteLength).toBe(262144);
  expect(()=>woodMaps(['unknown'])).toThrow(/Unknown timber/);
});
