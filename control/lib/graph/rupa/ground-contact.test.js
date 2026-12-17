import {it,expect} from 'vitest';
import {groundContact,contactTypes} from './ground-contact.js';

it('measures support from the deformed bed with a distributed rim and constant mass',()=>{
  const depths=contactTypes.map(kind=>{
    const c=groundContact(kind);
    expect(c.sole()).toEqual([0,0]);
    const [heel,toe]=c.land();
    expect(heel).toBe(c.z(0,-.078));
    if(kind!=='water')expect(heel).toBeLessThan(toe);
    expect(Math.max(...c.bed.sand)).toBeLessThan(200);
    for(let i=0;i<60;i++)c.step();
    expect(c.conserved()).toBe(true);
    return -heel;
  });
  expect(depths[1]).toBeGreaterThan(depths[2]);
  expect(depths[2]).toBeGreaterThan(depths[0]);
  expect(depths[3]).toBeCloseTo(0);
});
it('drying leaves the dent and reduces the next sink',()=>{
  const c=groundContact('clay');
  c.land();for(let i=0;i<60;i++)c.step();
  c.dryOut();for(let i=0;i<60;i++)c.step();
  const [heel]=c.sole();
  expect(heel).toBeLessThan(-.04);
  expect(heel-c.land()[0]).toBeLessThan(.015);
  expect(c.conserved()).toBe(true);
});
it('displaces water around a solid contact while the bed stays rigid',()=>{
  const c=groundContact('water');
  for(let i=0;i<16;i++)c.step(.045);
  expect(Math.max(...c.liquid.fluid.d)).toBeGreaterThan(.045);
  expect(c.sole()).toEqual([0,0]);
  for(let i=0;i<30;i++)c.step(0);
  expect(c.conserved()).toBe(true);
});
it('does no work at zero load and rejects unsupported strengths',()=>{
  const c=groundContact('sand');
  expect(c.land(0)).toEqual([0,0]);
  expect(()=>c.land(-1)).toThrow();
  expect(()=>c.land(NaN)).toThrow();
});
