import {it,expect} from 'vitest';
import {waterfallProfile,connectFalls} from './waterfall.js';

const plan={id:'falls-1',form:'falls',lip:[0,0,12],dir:[1,0,0],width:3,brook:{line:[[-2,0,12],[-.25,0,12]],half:.7},pool:{at:[7,0,-1],r:2}};
it('derives the sheet flight time from its drop and ignores submerged lips',()=>{
  const s=waterfallProfile(plan);
  expect(s.lip[2]-4.9*s.flight**2).toBeCloseTo(s.landing[2],9);
  expect(s.landing[0]).toBeGreaterThan(s.lip[0]);
  expect(waterfallProfile({...plan,lip:[0,0,-2]})).toBeUndefined();
});
it('extends the stream with a spill-level pool, sharing its full outlet edge',()=>{
  const line=Array.from({length:10},(_,i)=>[4+i,0,i===7?.5:0]);
  const faces=[{water:true,fallSource:plan.id,fill:'#009999'}];
  for(let i=0;i<9;i++){
    const edge=p=>[[p[0],-1,p[2]],[p[0],1,p[2]]];
    const [a,d]=edge(line[i]),[b,c]=edge(line[i+1]);
    faces.push({ford:true,group:'water:ford',water:true,corners:[a,b,c,d]});
  }
  const payload={faces},ford={line,half:1};
  const field={nx:15,ny:9,x0:0,y0:-4,z0:-3,z1:14,dx:1,heights:new Uint16Array(135).fill(30000)};
  const s=connectFalls(payload,field,[plan],[ford]);
  expect(s.landing[2]).toBe(.5);
  expect(payload.faces.every(f=>f.group==='water')).toBe(true);
  expect(payload.faces.filter(f=>f.corners.filter(p=>p[0]===10&&p[2]===.5).length===2)).toHaveLength(2);
  expect(ford.line.every((p,i)=>!i||p[2]<=ford.line[i-1][2])).toBe(true);
  expect(field.heights[0]).toBe(30000);
  expect(field.heights[4*15+6]).toBeLessThan(30000);
});
it('leaves a disconnected falls plan alone',()=>{
  const payload={faces:[]};
  expect(connectFalls(payload,{},[plan],[])).toBeUndefined();
  expect(payload.faces).toEqual([]);
});
