import {it,expect} from 'vitest';
import {coverageBrief,sequenceBrief} from './direction.js';
import {scoutShots} from './scout.js';
import {normalizeShoot} from './plan.js';
import {cueSheet,timeline} from '../rehearsal/timeline.js';
import {filmOfOrder} from '../film/order.js';

const subjects=new Map(['a','b'].map((id,i)=>[id,{id,kind:'walker',box:{hgt:1.75},at:t=>({pos:[i*1.4,t,0],heading:0})}]));
it.each(['classic','pursuit','action','confrontation','fight','product','architecture','discovery'])('scouts %s as an editable deterministic plan',intent=>{
  const brief={intent,subjects:['fight','confrontation'].includes(intent)?['a','b']:['a'],style:'espionage',seed:12,preview:false};
  const take=b=>scoutShots(coverageBrief(b).scout,{subjects,aspect:16/9});
  const result=take(brief);
  expect(result.plan.shots).toHaveLength(3);
  expect(take(brief).plan).toEqual(result.plan);
  expect(take({...brief,seed:33}).plan).not.toEqual(result.plan);
  expect(()=>normalizeShoot(result.plan)).not.toThrow();
});
const brief={arc:'suspense',seed:11,subjects:['ana','ben'],duration:14,moments:[
  {type:'intent',opens:'arrival'},{type:'commitment',delays:'arrival'},{type:'reaction',resolves:'arrival'}]};
it('shares the clock with film, live beats, rehearsal and the exhibit edit',()=>{
  const r=sequenceBrief(brief);
  expect(()=>filmOfOrder(r.film.order)).not.toThrow();
  expect(r.live.flatMap(x=>x.beats).reduce((t,b)=>t+b.for,0)).toBeCloseTo(14);
  const sheet=cueSheet(r.live);
  expect(sheet.seconds).toBeCloseTo(14);
  expect(sheet.cues.some(c=>c.kind==='gesture')).toBe(true);
  expect(r.exhibit.explain.cuts).toEqual(r.plan.beats.slice(1).map(b=>b.at/14));
  expect(timeline([{id:'</script>',beats:[{wait:1}]}],'cutscene').match(/<\/script>/g)).toHaveLength(1);
});
it('rejects ambiguous requests and impossible cuts',()=>{
  expect(()=>coverageBrief({intent:'fight',subjects:['a'],seed:0})).toThrow();
  expect(()=>coverageBrief({intent:'classic',subjects:['a'],seed:-1})).toThrow();
  expect(()=>sequenceBrief({...brief,duration:3})).toThrow();
  expect(()=>sequenceBrief({...brief,moments:[{type:'unknown'}]})).toThrow();
});
