import assert from 'node:assert/strict';
import {episode,orders,limits} from './compare05.mjs';
import {modes} from './topology05.mjs';
import {digest} from './trials.mjs';

export function project(env,variant) {
  if(variant==='original') return env;
  const families=new Map();
  const choices=env.choices.map(({op})=>{
    if(!families.has(op)) families.set(op,families.size);
    return {op:variant==='ungrouped'?0:families.get(op)};
  });
  const grades={...env.grades};
  const replies={}, fields=Object.keys(env.goal);
  for(const [path,r] of Object.entries(env.replies)) {
    const hits=fields.map(k=>r.ok && r.sample[k]===env.goal[k]);
    const met=variant==='drop-control'?hits[0]:hits.every(Boolean);
    // A relaxed candidate that violates the original predicate fails before
    // final grading. Study 05 never assigned such plans a successful grade.
    if (met && !hits.every(Boolean)) grades[path]={pass:false};
    if(variant==='fields') {
      replies[path]=r.ok?{ok:true,sample:Object.fromEntries(fields.map(k=>[k,r.sample[k]]))}:{ok:false};
    } else {
      // Ternary outcome. Keep feasibility separate from goal satisfaction.
      replies[path]=((!r.ok && variant!=='binary') || (variant==='prune' && !met))?{ok:false}:{ok:true,sample:{met}};
    }
  }
  return {...env,choices,replies,grades,goal:variant==='fields'?env.goal:{met:true}};
}

export function signals(envs,reference) {
  assert.equal(digest(envs),reference.environment);
  const rows=[],results=[];
  for(const variant of ['original','fields','ternary','binary','prune','ungrouped','drop-control']) {
    let framed=0,bytes=0, wire=0, previews=0, pass=0, incorrect=0, changed=0, differentWinner=0, optimal=0;
    let i=0;
    for(const env of envs) {
      const source=project(env,variant);
      for(const order of orders(env.choices)) for(const [budget,lim] of Object.entries(limits)) for(const mode of modes) {
        const r={budget,...episode(source,order,mode,lim)};
        if(variant==='original') rows.push(r);
        const base=rows[i++];
        assert.equal(base.task,r.task);
        bytes+=r.bytes;
        pass+=Number(r.pass);
        optimal+=Number(r.optimal);
        incorrect+=Number(r.invalid);
        previews+=r.previews;
        changed+=Number(JSON.stringify(base.trace)!==JSON.stringify(r.trace));
        differentWinner+=Number(r.winner!==base.winner);
        // Compact JSON of one ordered digit array per batch, excluding transport.
        for(const batch of r.trace) {
          framed+=Buffer.byteLength(JSON.stringify(batch.map(p=>source.replies[p])));
          if (variant!=='ternary') continue;
          const codes=batch.map(p=>{
            const x=source.replies[p];
            if(!x.ok) return 0;
            return Object.entries(source.goal).every(([k,v])=>x.sample[k]===v)?2:1;
          });
          const packet=JSON.stringify(codes);
          wire+=Buffer.byteLength(packet);
          const decoded=JSON.parse(packet).map(c=>c===0?{ok:false}:{ok:true,sample:{met:c===2}});
          assert.deepEqual(decoded,batch.map(p=>source.replies[p]));
        }
      }
    }
    if(variant==='original') assert.equal(digest(rows),reference.trace);
    if(variant==='ternary'||variant==='fields') assert.equal(changed+differentWinner,0);
    results.push({variant,episodes:i,pass,optimal,incorrect,changed,differentWinner,previews,
      replyBytes:bytes,framedBytes:framed,...(variant==='ternary'?{digitArrayBytes:wire}:{})});
  }
  return results;
}
