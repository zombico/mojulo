import assert from 'node:assert/strict';
import {games,contacts} from './cases08.mjs';
import {check} from './study08.mjs';
import {goals} from './resolution07.mjs';
import {passes} from './study07.mjs';

function row(task,answers) {
  const allowed=[],truth=[];
  for(const [j,r] of task.candidates.entries()) {
    if(check(r,task.base,Object.entries(task.guards)).ok) allowed.push(j);
    if(task.judge(r)) truth.push(j);
  }
  assert.deepEqual(allowed,truth);
  return {id:task.id,answers,allowed:allowed.length?allowed:[-1]};
}

function fields(g) {
  const kind=g.kind??'either';
  return {kind,strong:!!g.minimum,preserve:!!g.preserve,
    transfer:kind==='transfer',impression:kind==='impression',either:kind==='either'};
}

export function cases(doc,data) {
  const tasks=games(doc);
  const groups=[
    {domain:'Sunset',world:0,keys:['shared'],rows:tasks.slice(0,2).map(t=>row(t,{shared:t.id==='shared'}))},
    {domain:'Survey',world:0,keys:['active'],rows:tasks.slice(2).map(t=>row(t,{active:t.id==='active'}))}
  ];
  const keys=['kind','strong','preserve'];
  const grid=[];
  for(const kind of ['either','impression','transfer']) for(const strong of [false,true])
    for(const preserve of [false,true]) grid.push({kind,strong,preserve});
  for(const [world,d] of data.entries()) {
    const rows=contacts([d]).map((t,i)=>row({...t,id:goals[i].id},fields(goals[i])));
    groups.push({domain:'Mandala',world,keys,rows});
    const expanded=grid.map(({kind,strong,preserve})=>{
      const g={kind:kind==='either'?undefined:kind,minimum:strong ? .65 : undefined,preserve};
      const guards={};
      if(g.kind) guards.kind=kind;
      if(strong) guards.strength=['>=',.65];
      if(preserve) guards.changed=false;
      const t=contacts([d])[0];
      return row({...t,id:[kind,strong,preserve].join('-'),guards,
        judge:r=>passes(d.records[t.candidates.indexOf(r)],g)},fields(g));
    });
    groups.push({domain:'Expanded',world,keys,rows:expanded});
  }
  return groups;
}
