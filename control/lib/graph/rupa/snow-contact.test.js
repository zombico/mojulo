import {it,expect} from 'vitest';
import {snowContact} from './snow-contact.js';

it.each(['dusting','cover','deep'])('preserves %s snow through traffic and overlapping edge impacts',spec=>{
  const s=snowContact(spec),b=s.bed,m=b.mass();
  s.walk(.8);s.drive(1.65);
  expect(b.packed.some(v=>v>0)).toBe(true);
  expect(b.mass()).toBe(m);
  for(const [x,y] of [[3.6,.8],[0,0],[0,.2],[7.19,3.23]]){
    s.blast(x,y);
    expect(b.mass()).toBe(m);
    expect(b.sand.every(v=>v>=0)&&b.packed.every(v=>v>=0)).toBe(true);
  }
});
it('exposes the road without changing the kerb or sidewalk',()=>{
  const s=snowContact('cover',true),b=s.bed,base=b.baseF.slice(),m=b.mass();
  s.drive(4.2);s.blast(6,2.4);
  expect(b.heightAt(6,2.4)).toBeCloseTo(0);
  expect(b.baseF.every((v,i)=>v===base[i])).toBe(true);
  expect(b.mass()).toBe(m);
});
it('covers old prints while keeping the packed layer',()=>{
  const s=snowContact(),b=s.bed;
  s.walk(.8);
  const packed=b.packed.slice(),m=b.mass();
  expect(s.snowfall()).toBe(30*b.cols*b.rows);
  expect(b.mass()-m).toBe(30*b.cols*b.rows);
  expect(b.packed.every((v,i)=>v===packed[i])).toBe(true);
});
