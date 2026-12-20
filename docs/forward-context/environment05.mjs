import assert from 'node:assert/strict';
import {forwardContext} from './forward.mjs';
import {cases,read,grade,make,oracle} from './course04.mjs';
import {digest} from './trials.mjs';

// Same two incoming hops as Study 04. Discovery is fixed and outside all timers.
export function discover(t) {
  const queue=forwardContext({op:'locate',text:t.text}).matches.map(m=>[m.id,0]);
  const seen=new Set(), choices=[];
  for(const [id,d] of queue) {
    if(seen.has(id)) continue;
    seen.add(id);
    const edit=forwardContext({op:'resolve',id}).documentedEdit;
    choices.push(...t.actions.filter(a=>a.op===edit));
    if(d<2) for(const [a,,b] of forwardContext({op:'inspect',id}).edges) {
      if(b===id) queue.push([a,d+1]);
    }
  }
  return choices;
}

export function* paths(ids, prefix=[]) {
  for (const i of ids) {
    if(prefix.includes(i)) continue;
    const plan=[...prefix,i];
    yield plan;
    if(plan.length<3) yield* paths(ids,plan);
  }
}

// Cache the actual public replies once. No driver sees the table or pass labels.
// Every lookup still consumes one preview and the full reply byte count.
export function compile(fresh) {
  return cases().map(t=>{
    const minimum=oracle(fresh,t), w=make(fresh,t), start=digest(w.state());
    const choices=discover(t), replies={}, grades={};
    for(const path of paths(choices.map((_,i)=>i))) {
      const actions=path.map(i=>choices[i]);
      const response=w.apply(actions);
      if(!response.ok) {replies[path]=response; continue;}
      const sample=read(w,t);
      replies[path]={ok:true,sample};
      assert.ok(w.undo());
      if(!Object.entries(t.goal).every(([k,v])=>sample[k]===v)) continue;
      const check=make(fresh,t);
      assert.ok(check.apply(actions).ok);
      grades[path]={pass:grade(check,t),final:digest(check.state())};
    }
    assert.equal(digest(w.state()),start);
    const valid=Object.entries(grades).filter(([,g])=>g.pass);
    assert.equal(valid.length?Math.min(...valid.map(([k])=>k.split(',').length)):null,minimum);
    return {name:t.name,start,goal:t.goal,minimum,choices,replies,grades};
  });
}
