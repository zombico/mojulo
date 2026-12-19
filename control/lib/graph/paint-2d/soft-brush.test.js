import {describe,it,expect} from 'vitest';
import {softBrush} from './soft-brush.js';

function surface(){
 const data=new Uint8ClampedArray(17*17*4);
 return softBrush({width:17,height:17,data});
}
describe('soft brush',()=>{
 it('feathers an elliptical tip without darkening transparent edges',()=>{
  const {dab,sample}=surface();
  dab(8.5,8.5,6,[190,90,50],{aspect:.5,flow:1});
  expect(sample(8,8)).toEqual([190,90,50,1]);
  expect(sample(11,8)[3]).toBeCloseTo(.5);
  expect(sample(11,8)[0]).toBe(190);
  expect(sample(8,11)[3]).toBe(0);
 });
 it('picks up local colour and carries it beyond the painted patch',()=>{
  const {dab,stroke,sample}=surface();
  dab(8.5,8.5,3,[240,80,40],{flow:1,hardness:1});
  stroke([[2.5,8.5],[15.5,8.5]],1,{pickup:.6,flow:1,spacing:1});
  expect(sample(3,8)[3]).toBe(0);
  expect(sample(14,8)[0]).toBe(240);
  expect(sample(14,8)[3]).toBeGreaterThan(.8);
 });
 it('clips at the sheet boundary and guards against zero spacing',()=>{
  const {dab,stroke,sample}=surface();
  dab(-.3,2.5,3,[40,70,80]);
  expect(sample(0,2)[3]).toBeGreaterThan(0);
  expect(sample(16,1)[3]).toBe(0);
  expect(()=>stroke([[1,2],[5,2]],3,{spacing:0})).toThrow();
 });
});
