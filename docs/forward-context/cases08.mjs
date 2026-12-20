import assert from 'node:assert/strict';
import {goals} from './resolution07.mjs';
import {passes} from './study07.mjs';

function table(doc,header,count) {
  const lines=doc.slice(doc.indexOf('| '+header)).split('\n').slice(2,2+count);
  return lines.map(line=>line.split('|').slice(2,-1).map(x=>x.trim()));
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const delivery=n=>[n,3-n,Number(n===3)];
const actors=['lead','second','mixed','stranger'];
const schedules=['now','pause','late'];
const finish=[6,11,20];
const other=[10,15,24];

export function games(doc) {
  const credit=table(doc,'Moving actor',4).map(row=>row.map(x=>x.split(' / ').map(Number)));
  const scans=table(doc,'t8 entry',3).map(row=>row.map(x=>{
    const [time,messages]=x.split(' / ');
    return [+time,messages==='none'?[]:messages.split(', ').map(Number)];
  }));
  const results=[];
  for(const shared of [false,true]) {
    const candidates=[0,1].map(i=>Object.fromEntries(actors.map((a,j)=>[a,credit[j][i]])));
    const good=candidates[Number(shared)];
    const stress=[{...good,mixed:delivery(1)},{...good,stranger:delivery(3)},
      {...good,second:shared?[3,0,2]:delivery(3)}];
    const guards={second:delivery(shared?3:0),mixed:delivery(shared?3:2),stranger:delivery(0)};
    const judge=r=>actors.every((a,i)=>same(r[a],credit[i][Number(shared)]));
    results.push({domain:'Sunset',id:shared?'shared':'scout',base:{lead:delivery(3)},guards,candidates,stress,judge});
  }
  for(const active of [true,false]) {
    const candidates=[0,1,2].map(i=>({
      ...Object.fromEntries(schedules.flatMap((a,j)=>[[a,scans[j][i][0]],[a+'Cue',scans[j][i][1]]])),
      t9:other,t12:other,progress:true
    }));
    const good=candidates[active?2:1];
    const guards={pause:11,late:20,t9:other,t12:other,progress:true};
    for(const [i,a] of schedules.entries()) guards[a+'Cue']=[6,12].filter(t=>!active||t<finish[i]);
    const stress=[{...good,pause:9},{...good,late:14},{...good,t9:finish},{...good,t12:finish},
      {...good,progress:false},{...good,nowCue:[6]},{...good,pauseCue:[]},{...good,lateCue:[]}];
    const judge=r=>r.progress===true&&same(r.t9,other)&&same(r.t12,other)&&
      schedules.every((a,j)=>same([r[a],r[a+'Cue']],scans[j][active?2:1]));
    results.push({domain:'Survey',id:active?'active':'persistent',base:{now:6},guards,candidates,stress,judge});
  }
  for(const task of results) {
    assert.equal(task.candidates.filter(task.judge).length,1);
    assert.ok(task.stress.every(r=>!task.judge(r)));
  }
  return results;
}

export function contacts(data) {
  return data.flatMap(({records},i)=>goals.map(g=>{
    const guards={};
    if(g.kind) guards.kind=g.kind;
    if(g.minimum) guards.strength=['>=',g.minimum];
    if(g.preserve) guards.changed=false;
    const candidates=records.map(r=>({
      contact:r.accepted&&r.marks.length===1,
      kind:r.marks[0]?.transfer?'transfer':'impression',
      strength:r.marks[0]?.strength,changed:r.finalSoft!==r.originalSoft
    }));
    const truth=new Map(candidates.map((r,j)=>[r,passes(records[j],g)]));
    return {domain:'Mandala',id:i+'-'+g.id,base:{contact:true},guards,candidates,stress:[],judge:r=>truth.get(r)};
  }));
}

export function persistence(fresh) {
  const w=fresh();
  const read=ops=>{
    assert.ok(w.apply(ops).ok);
    return structuredClone(w.state().marks);
  };
  const original=read([{op:'rain',region:'coast',on:true},{op:'wait',ticks:40},{op:'boot',x:2,z:8}]);
  const edited=read([{op:'soft',region:'coast',value:1}]);
  assert.deepEqual(edited,original);
  const aged=read([{op:'wait',ticks:5}]);
  assert.equal(aged[0].strength,original[0].strength);
  assert.ok(aged[0].left<original[0].left);
  return {original,edited,aged};
}
