import { expect, it } from 'vitest';
import { crossover, scenario } from './scale-core.js';
import { readWorldTaiji } from '../../../lib/graph/effects/world-taiji.js';
import { createPackedTaijiGPU } from '../../../lib/graph/effects/taiji-webgpu.js';

it('isolates stress budgets and keeps route lengths fixed at each depth', async () => {
  for (let d=0;d<=2;d++) {
    const pack = scenario(1024,d);
    expect(pack.roots.map(r=>r.offset)).toEqual([0,128,256,384,512,640,768,896]);
    expect(pack.data[1].length).toBe(4*1024*(d+1));
    expect(pack.data[0][4]).toBe(6);
    await expect(createPackedTaijiGPU({},pack,3)).rejects.toThrow(/aligned/);
  }
  expect(()=>readWorldTaiji([{id:'too many',at:[0,0,0],dust:16384}])).toThrow();
});
it('ignores isolated wins, failed parity and a single final point', () => {
  const rows=[.7,1.1,.82,.9].map((x,i)=>({valid:true,count:1024<<i,ms:[1,x]}));
  expect(crossover(rows,0,1)).toBe(4096);
  rows[2].valid=false;
  expect(crossover(rows,0,1)).toBeNull();
});
