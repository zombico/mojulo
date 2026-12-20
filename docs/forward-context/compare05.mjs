import assert from 'node:assert/strict';
import {drive,modes} from './topology05.mjs';
import {digest} from './trials.mjs';

export const limits={
  work12:{work:12,rounds:12},
  actions24:{work:156,rounds:156,actionCap:24},
  deadline5:{work:15,rounds:5},
  full:{work:156,rounds:156}
};
export function orders(choices) {
  const ids=choices.map((_,i)=>i);
  assert.ok([3,6].includes(ids.length));
  const starts=ids.length===3?[ids,[...ids].reverse()]:[ids];
  return starts.flatMap(a=>a.map((_,i)=>[...a.slice(i),...a.slice(0,i)]));
}

export function episode(env,order,mode,limit) {
  const trace=[], seen=new Set();
  let bytes=0, actions=0;
  const {choices,goal}=env;
  const {winner,stop}=drive({choices,goal,order},batch=>{
    assert.ok(batch.length>0 && batch.length<=3);
    trace.push(batch);
    return batch.map(path=>{
      assert.ok(!seen.has(path.join(',')));
      seen.add(path.join(','));
      const reply=env.replies[path];
      assert.ok(reply);
      bytes+=Buffer.byteLength(JSON.stringify(reply));
      actions+=path.length;
      return structuredClone(reply);
    });
  },mode,limit);
  assert.ok(trace.length<=limit.rounds && seen.size<=limit.work && actions<=(limit.actionCap??Infinity));
  const grade=winner?env.grades[winner]:null;
  if(winner) assert.ok(grade);
  return {task:env.name,order:order.join(''),mode,stop,
    feasible:env.minimum!==null,pass:!!grade?.pass,optimal:!!grade?.pass&&winner.length===env.minimum,
    invalid:!!winner&&!grade.pass,previews:seen.size,rounds:trace.length,actions,bytes,
    winner:winner?.join('')??'',trace};
}
export function sweep(envs) {
  const rows=[];
  for(const env of envs) for(const order of orders(env.choices)) {
    for(const [budget,limit] of Object.entries(limits)) {
      const group=modes.map(mode=>({budget,...episode(env,order,mode,limit)}));
      if(budget==='full') for(const r of group) assert.equal(r.pass,r.feasible);
      if(budget!=='deadline5') for(const i of [1,6]) assert.equal(group[i].winner,group[0].winner);
      rows.push(...group);
    }
  }
  const scores=[];
  for(const budget of Object.keys(limits)) for(const mode of modes) {
    const group=rows.filter(r=>r.budget===budget&&r.mode===mode);
    const total=k=>group.reduce((s,r)=>s+Number(r[k]),0);
    const row={budget,mode,n:group.length};
    for(const k of ['feasible','pass','optimal','invalid','previews','rounds','actions','bytes']) row[k]=total(k);
    scores.push(row);
  }
  return {summary:{environment:digest(envs),episodes:rows.length,trace:digest(rows),limits,scores},rows};
}

// Keep the two group sizes (1+2 for boots, 1+5 for roofs). Assign the
// singleton to each position in turn, without exposing its semantic label.
// Six slots give every task equal weight. The three-choice cases repeat twice.
export function controls(envs) {
  const rows=[];
  for(const env of envs) for(const order of orders(env.choices)) {
    for(const [budget,limit] of Object.entries(limits)) {
      for(let slot=0;slot<6;slot++) {
        const choices=env.choices.map((a,i)=>({...a,op:Number(i===order[slot%order.length])}));
        rows.push({slot,budget,...episode({...env,choices},order,'hierarchy',limit)});
      }
    }
  }
  return Object.keys(limits).map(budget=>{
    const g=rows.filter(r=>r.budget===budget);
    const avg=field=>g.reduce((s,r)=>s+Number(r[field]),0)/6;
    return {budget,pass:avg('pass'),optimal:avg('optimal'),previews:avg('previews'),rounds:avg('rounds')};
  });
}

export function curve(envs) {
  const out=[];
  for(let actionCap=1;actionCap<=36;actionCap++) for(const mode of modes) {
    let pass=0,optimal=0;
    for(const env of envs) for(const order of orders(env.choices)) {
      const r=episode(env,order,mode,{work:156,rounds:156,actionCap});
      pass+=Number(r.pass);
      optimal+=Number(r.optimal);
    }
    out.push({actionCap,mode,pass,optimal});
  }
  return out;
}
