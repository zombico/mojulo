import { describe, it, expect } from 'vitest';
import { newBrush, dipBrush, dragBrush, brushLevel, strokeEnvelope, paperGrain, paint2D } from './index.js';
import { bakePainting } from './bake.js';
import { expandNeoRembrandt } from '../neo-rembrandt/index.js';
import { compilePublication } from '../publication/publication.js';

const paper = { stock: 'laid', seed: 38, wear: .25 };
const surface = paperGrain(paper);
const sweep = y => ({points:[[25,y],[100,y-7],[210,y+5],[333,y-6],[420,y]]});
const sum = a => a.reduce((s, x) => s+x, 0);
const recipe = { paper, ink:{ medium:'carbon' }, brush:{capacity:24000}, commands:[sweep(40),sweep(100),{dip:.5},sweep(160)] };

describe('rBrush reservoirs', () => {
  it('uses the ordinary rBrush envelope unchanged', () => {
    const stroke = { ...sweep(40), seed:'brush', width:26, profile:'brush-pen' };
    const {marks} = expandNeoRembrandt({marks:[{kind:'rBrush',mode:'2d',points:stroke.points,seed:'brush',
      matter:{phase:'ink', envelope:{profile:stroke.profile,width:stroke.width}}}]});
    expect(strokeEnvelope(stroke).points).toEqual(marks[0].points);
  });
  it('pairs both ribbon edges in travel order across a straight stroke', () => {
    const { left, right } = strokeEnvelope({ points: [[20,50],[380,50]] });
    expect(left.every(([x,y],i) => x === right[i][0] && y > right[i][1])).toBe(true);
    const r = dragBrush(newBrush(), { w:400,h:100 }, { points: [[20,50],[380,50]] });
    expect(r.deposit[50*400+45]).toBeGreaterThan(0);
    expect(r.deposit[50*400+350]).toBeGreaterThan(0);
  });
  it('debits only deposited pigment and breaks up without a dry profile', () => {
    let b = newBrush(recipe.brush);
    const fresh = b;
    for (let i=0;i<7;i++) {
      const r = dragBrush(b,surface,sweep(40+i*60));
      const control = dragBrush(b,surface,sweep(40+i*60),{pooled:true});
      expect(sum(r.deposit)).toBeCloseTo(r.spent,7);
      expect(sum(control.deposit)).toBeCloseTo(r.spent,7);
      expect(r.state).toEqual(control.state);
      if (i === 5) {
        expect(brushLevel(r.state).active).toBe(3);
        expect(r.deposit.filter(x=>x>.05).length).toBeLessThan(control.deposit.filter(x=>x>.05).length);
      }
      b = r.state;
    }
    expect(brushLevel(b).remaining).toBe(0);
    expect(dipBrush(b)).toEqual(fresh);
    expect(brushLevel(dipBrush(b,.5)).remaining).toBeCloseTo(12000);
    expect(dragBrush(b,surface,sweep(40)).spent).toBe(0);
  });
  it('resumes exactly from a JSON checkpoint and leaves the input untouched', () => {
    const first = paint2D({...recipe,commands:recipe.commands.slice(0,1)});
    const rest = paint2D({...recipe,brush:JSON.parse(JSON.stringify(first.state)),commands:recipe.commands.slice(1)});
    const whole = paint2D(recipe);
    expect(rest.state).toEqual(whole.state);
    expect(whole.deposit.every((n,i)=>n===first.deposit[i]+rest.deposit[i])).toBe(true);
    expect(brushLevel(first.state).remaining).toBeGreaterThan(brushLevel(rest.state).remaining);
  });
  it('ignores off-sheet contact and validates the state', () => {
    const b = newBrush();
    expect(dragBrush(b,surface,sweep(-300)).spent).toBe(0);
    expect(dragBrush(b,surface,{...sweep(40),pressure:0}).spent).toBe(0);
    expect(()=>brushLevel({...b,pigment:[-1]})).toThrow();
    expect(()=>newBrush({count:900})).toThrow();
    expect(()=>dipBrush(b,-1)).toThrow();
    expect(()=>paint2D({...recipe,commands:[{dip:1,...sweep(33)}]})).toThrow();
  });
  it('embeds the standalone PNG unaltered in a book', () => {
    const {png} = bakePainting(recipe);
    const C = compilePublication({title:'Proof',kind:'notebook',chapters:[{blocks:[{painting:recipe,caption:'Four moves'}]}]});
    expect(C.chapters[1].body.includes(png.toString('base64'))).toBe(true);
  });
});
