import { expect, it } from 'vitest';
import { validateCuts } from './workbench-cuts.js';
import { latheToFaces } from './lathe-faces.js';
import { validateLathes } from './lathe.js';
import { sweepToFaces, validateSweeps } from './sweep-faces.js';
import { BRUSH_PRESETS, resolveFormBrush } from './form-brush.js';

const post={id:'post',axisFrom:{x:0,y:0,z:0},axisTo:{x:0,y:0,z:4},profile:[{t:0,radius:1},{t:1,radius:1}]};
const line={id:'line',path:[[0,0,0],[0,0,4]],radius:1};
for (const [name, spec, bake] of [['sweep',line,sweepToFaces],['lathe',post,latheToFaces]]) {
  it(name+' leaves zero pressure byte-identical and fits within the part budget',()=>{
    const plain=bake(spec);
    expect(bake({...spec,brush:{pressure:0}})).toEqual(plain);
    for (const preset of Object.keys(BRUSH_PRESETS)) {
      const faces=bake({...spec,brush:preset});
      expect(faces.length).toBeLessThanOrEqual(16384);
      const points=faces.flatMap(f=>f.corners);
      const offsets=points.filter(([x,y])=>Math.hypot(x,y)>1e-8).map(([x,y])=>Math.abs(Math.hypot(x,y)-1));
      expect(Math.max(...offsets)).toBeGreaterThan(.01);
      expect(Math.max(...offsets)).toBeLessThanOrEqual(BRUSH_PRESETS[preset].pressure+1e-6);
      expect(points.every(([x,y,z])=>z!==0&&z!==4||Math.hypot(x,y)<1e-8||Math.abs(Math.hypot(x,y)-1)<1e-6)).toBe(true);
      const edges=new Map();
      const key=p=>p.map(x=>Math.round(x*1e6)).join(',');
      for (const {corners} of faces) corners.forEach((p,i)=>{
        const a=key(p),b=key(corners[(i+1)%4]); if(a===b)return;
        const k=[a,b].sort().join(':');edges.set(k,(edges.get(k)||0)+1);
      });
      expect([...edges.values()].every(v=>v===2)).toBe(true);
    }
  });
}
it('reflects the pattern as a whole and replays seed zero',()=>{
  const f=hand=>resolveFormBrush({preset:'wood-grain',seed:0,hand}).sample;
  expect(f(1)(.2,.7,.5)).toBe(f(-1)(.2,-.7,.5));
  expect(f(1)(.2,.7,.5)).toBe(f(1)(.2,.7,.5));
});
it('rejects unknown controls, silent mesh truncation and cuts on brushed geometry',()=>{
  for(const brush of ['unknown',{foo:0},{turns:3},{pressure:-1},{seed:1.2},{hand:2},{detail:'tiny'}]){
    expect(validateLathes([{...post,brush}],[]).join()).toMatch(/brush/);
    expect(validateSweeps([{...line,brush}]).join()).toMatch(/brush/);
  }
  expect(validateLathes([{...post,brush:'silk-lock',samples:1024}],[]).join()).toMatch(/budget/);
  expect(validateSweeps([{...line,brush:'silk-lock',sides:1024}]).join()).toMatch(/budget/);
  expect(validateCuts({lathes:[{...post,brush:'wood-grain'}],sweeps:[line],cuts:[{id:'cut',from:'post',subtract:['line']}]}).join()).toMatch(/brushed/);
});
