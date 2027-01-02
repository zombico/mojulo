import {describe,it,expect} from 'vitest';
import {paintingDescription,paintingGuide,preparePainting} from './limits.js';
import {paintingEdition} from './edition.js';
import {paint} from './paint.js';

const triangle={tool:'fill',color:'#768910',points:[[1,1],[90,20],[12,78]]};
const heavy={w:1280,h:720,layers:[
  {id:'left',marks:Array(35).fill(triangle)},
  {id:'right',opacity:0,marks:Array(35).fill(triangle)}
]};
const request=painting=>({rehearse:{study:'painting',painting}});
describe('The artist inherits the same limits the renderer enforces',()=>{
  it('counts hidden marks and the entire canvas, across layers',()=>{
    const guide=paintingGuide(1280,720);
    expect(guide.triangleFillsAlone).toBe(69);
    expect(paintingDescription()).toContain(String(paintingGuide().triangleFillsAlone)+' triangle fills');
    expect(new RegExp(guide.idPattern,'i').test('two words')).toBe(false);
    const {check}=preparePainting(heavy);
    expect(check.work).toBe(70*(1280+3)*720);
    expect(()=>paint(heavy)).toThrow(/across all layers/);
    const below=structuredClone(heavy);
    below.layers[1].marks.pop();
    expect(preparePainting(below).check.ok).toBe(true);
    expect(preparePainting({layers:[guide.example]}).check.ok).toBe(true);
  });
  it('prices all four gestures at their actual length',()=>{
    for(const [tool,expected] of [['brush',240],['ink',230640],['dots',416]]){
      const q={tool,points:[[0,0],[3,4]],color:'#ffaa00'};
      const {check}=preparePainting({layers:[{id:'a',marks:[q]}]});
      expect(check.ok).toBe(true);
      expect(check.work).toBe(expected);
    }
  });
  it('reports independent issues before a replay, even with no usable camera or recording',async()=>{
    const q=structuredClone(heavy);
    q.layers[0].marks=[{...triangle,points:[...triangle.points,[12,78]]},...q.layers[0].marks.slice(1)];
    const result=await paintingEdition(request({...q,preflight:true}),{});
    expect(result.ok).toBe(false);
    expect(result.path).toBeUndefined();
    expect(result.preflight.repeats).toBe(1);
    expect(result.preflight.problems.join(' ')).toMatch(/duplicate.*budget/);
    await expect(paintingEdition(request(q),{})).rejects.toThrow(/duplicate.*budget/);
    expect((await paintingEdition(request({...q,preflight:true,fit:true}),{})).preflight.ok).toBe(true);
  });
  it('fits valid marks without changing originals or order and keeps an exact replay recipe',async()=>{
    const input={...heavy,fit:true};
    const before=structuredClone(input);
    const {spec,check}=preparePainting(input);
    expect(check.adjustedFrom.size).toEqual([1280,720]);
    expect(check.work).toBeLessThanOrEqual(check.limit);
    expect(70*(spec.w+1+3)*Math.round((spec.w+1)*720/1280)).toBeGreaterThan(check.limit);
    expect(spec.layers.map(l=>l.id)).toEqual(['left','right']);
    expect(spec.layers[1].opacity).toBe(0);
    expect(spec.fit).toBeUndefined();
    expect(preparePainting(spec).spec).toEqual(spec);
    expect(input).toEqual(before);
    const small={fit:true,w:128,h:96,layers:[{id:'A',marks:[{...triangle,points:[[1,1],...triangle.points]}]}]};
    const a=await paintingEdition(request(small));
    const b=await paintingEdition(a.recipe);
    expect(a.path).toBe(b.path);
    expect(a.preflight.adjustedFrom.repeats).toBe(1);
    expect(a.recipe.rehearse.painting.layers[0].marks[0]).toEqual(triangle);
  });
  it('retains strict structure and rejects a collapsed path even when fitting',()=>{
    const q=preparePainting({fit:true,parts:[],layers:[{id:'a',strokes:[]},{id:'a',
      marks:[{...triangle,points:[[0,0],[0,0],[2,2]]}]}]});
    const all=q.check.problems.join(' ');
    for(const detail of ['parts','strokes','unique','too few','duplicate'])expect(all).toContain(detail);
    expect(q.check.ok).toBe(false);
    expect(preparePainting({fit:'true'}).check.ok).toBe(false);
    expect(preparePainting({fit:true,w:2000,h:1024}).check.ok).toBe(false);
    expect(preparePainting({...heavy,fit:true,accent:'landing'}).check.problems.join(' ')).toMatch(/layer ID.*budget/);
  });
});
