import assert from 'node:assert/strict';
import {goals,policies,session,choose,partial,allFields} from './resolution07.mjs';
import {digest} from './trials.mjs';

// Independent examiner uses the original mark flag, numeric threshold and
// regional state directly. The controller cannot inspect this truth table.
export function passes(r,g) {
  if(!r.accepted||r.marks.length!==1) return false;
  if(g.preserve && r.finalSoft!==r.originalSoft) return false;
  const m=r.marks[0];
  if(g.kind==='transfer' && !m.transfer) return false;
  if(g.kind==='impression' && m.transfer) return false;
  return m.strength>=(g.minimum??0);
}

export function run(data) {
  const rows=[],traces=[];
  for(const [world,{records}] of data.entries()) for(const g of goals) {
    const expected=records.findIndex(r=>passes(r,g));
    for(const policy of policies) {
      const {ask,log}=session(records,{support:['inline','negotiated'].includes(policy)?partial:allFields});
      const answer=choose(g,records.length,ask,policy)??-1;
      const valid=answer>=0&&passes(records[answer],g);
      if(!['blind','cautious'].includes(policy)) assert.equal(answer,expected);
      const codes=log.events.map(e=>e.code);
      const row={world,goal:g.id,policy,expected,answer,valid:Number(valid),
        wrong:Number(answer>=0&&!valid),miss:Number(expected>=0&&answer===-1),
        calls:codes.length,detail:codes.filter(x=>x==='d').length,exact:codes.filter(x=>x==='x').length,
        resets:log.resets,request:log.request,reply:log.reply,total:log.request+log.reply};
      rows.push(row);
      traces.push(log.events);
    }
  }
  const aggregate=policies.map(policy=>{
    const subset=rows.filter(r=>r.policy===policy);
    const score={policy,n:subset.length,feasible:subset.filter(r=>r.expected>=0).length};
    for(const key of ['valid','wrong','miss','calls','detail','exact','resets','request','reply','total'])
      score[key]=subset.reduce((a,r)=>a+r[key],0);
    return score;
  });
  const caps=[];
  for(const budget of [{calls:5},{bytes:64},{bytes:128},{bytes:256}]) for(const policy of policies) {
    let solved=0,wrong=0,stops=0;
    for(const {records} of data) for(const g of goals) {
      const {ask,log}=session(records,{...budget,support:['inline','negotiated'].includes(policy)?partial:allFields});
      const answer=choose(g,records.length,ask,policy);
      if(answer!==null) {
        if(passes(records[answer],g)) solved++; else wrong++;
      }
      stops+=log.stops;
      assert.ok(log.events.length<=(budget.calls??Infinity));
      assert.ok(log.request+log.reply<=(budget.bytes??Infinity));
    }
    caps.push({...budget,policy,solved,wrong,stops});
  }
  const sweep=[];
  for(let mask=0;mask<8;mask++) {
    const support=allFields.filter((_,i)=>mask&(1<<i));
    let checked=0,exact=0,drawers=0,returns=0,totalBytes=0;
    for(const {records} of data) for(const goal of goals) for(const threshold of
      (goal.minimum?[.29,.30,.65,.70,.71,.80]:[undefined])) {
      const g=threshold?{...goal,minimum:threshold}:goal;
      const {ask,log}=session(records,{support});
      const answer=choose(g,records.length,ask,'negotiated',support)??-1;
      assert.equal(answer,records.findIndex(r=>passes(r,g)));
      checked++;
      exact+=log.events.filter(e=>e.code==='x').length;
      drawers+=log.events.filter(e=>e.code==='d').length;
      returns+=log.resets;
      totalBytes+=log.request+log.reply;
    }
    sweep.push({support,checked,drawers,exact,returns,totalBytes});
  }
  return {summary:{worlds:data.length,plans:data.reduce((n,w)=>n+w.records.length,0),
    source:digest(data),decisions:digest(rows),trace:digest(traces),aggregate,caps,sweep},rows,traces};
}
