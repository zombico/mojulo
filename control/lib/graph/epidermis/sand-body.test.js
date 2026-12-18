import { it, expect } from 'vitest';
import { bodyMarks } from './sand-body.js';

const sample = (part, around, along, hair, D={seed:3,body:1}) =>
  bodyMarks({part,around,along,girth:.3,length:.32},D,hair,.23);

it('leaves the pelvis untouched, including when given a terminal hair tract',()=>{
  expect(sample('pelvis',0,.4,{kind:'terminal',flow:0,length:8,density:50})).toBeNull();
});
it('places the nail on the dorsal tip and the navel at the front seam',()=>{
  expect(sample('finger',.5,.86).rough).toBeLessThan(0);
  expect(sample('finger',0,.86).rough).toBe(0);
  expect(sample('trunk',0,.31).gain[0]).toBeLessThan(.3);
  expect(sample('trunk',0,.31)).toEqual(sample('trunk',1,.31));
});
it('keeps the channels finite across chart boundaries and the same seed repeatable',()=>{
  const hair={kind:'terminal',flow:-.22,length:8,density:21};
  for (const part of ['finger','hand','trunk','forearm','upperArm','thigh','shank','foot']) {
    for (const a of [0,.25,.5,.75,1]) for(const u of [0,.38,.68,1]){
      const mark=sample(part,a,u,hair);
      expect(mark).toEqual(sample(part,a,u,hair));
      expect(mark.gain.every(x=>Number.isFinite(x)&&x>0)).toBe(true);
    }
  }
});
