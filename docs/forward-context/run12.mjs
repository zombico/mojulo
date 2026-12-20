import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {arms,host12,domains,groups,draw} from './host12.mjs';
import {readPCB} from './pcb.mjs';
import {digest} from './trials.mjs';
import {tree,replay,settle} from './intent09.mjs';

const root=process.argv[2],read=f=>readFileSync(f,'utf8');
const board=readPCB(read(root+'/Mojulo-PCB.html'));
assert.equal(board.rev,'3b688c9ed04730010c71e4558fd048bda4c17d35');
assert.equal(digest(draw),JSON.parse(read('study10.json')).draw);
assert.equal(digest(JSON.parse(read(root+'/fixture07.json'))),JSON.parse(read('study08.json')).fixture);
const all=groups(root),runs={};
const sum=(a,f)=>a.reduce((n,x)=>n+Number(f(x)),0);
for(const [id,arm] of Object.entries(arms)) {
  const log=read('logs12/'+id+'.jsonl').trim().split('\n').map(s=>JSON.parse(s));
  const host=host12(id,root),paths=draw.map(()=>[]);
  let unlocked,route,seen;
  for(const {cmd,reply} of log) {
    const v=host(cmd);
    assert.equal(reply,typeof v==='string'?v:JSON.stringify(v));
    if(cmd[0]==='route') {
      assert.ok(!route);
      route=cmd.slice(1);
      unlocked=v.unlocked;
      const [a,b,c,d,e,f]=route;
      const edge=(x,y,target)=>+y===target&&board.edges.some(([i,j,t])=>i===+x&&j===+y&&['import','dynamic','re-export'].includes(t));
      const hit=[edge(a,b,2821),edge(c,d,8103),e==='life.contact'&&f==='surface.marks'];
      assert.deepEqual(unlocked,domains.filter((_,i)=>hit[i]));
    }
    if(cmd[0]==='briefs') {
      seen=v.split('\n').slice(1).map(x=>JSON.parse(x)[0]);
      assert.deepEqual(seen,draw.flatMap((r,i)=>unlocked.includes(r.domain)?[i]:[]));
    }
    if(cmd[0]==='turn'&&v.answers) for(const entry of cmd.slice(1)) {
      const [n,k]=entry.split('=');
      assert.ok(seen.includes(+n));
      paths[+n].push(k);
    }
  }
  const rows=draw.map((r,i)=>{
    if(!unlocked.includes(r.domain)) return {i,domain:r.domain,blocked:true};
    const g=all.find(x=>x.domain===r.domain&&x.world===r.world);
    const goal=g.rows.find(x=>x.id===r.id);
    const restrict=(rows,k)=>rows.filter(x=>x.answers[k]===goal.answers[k]);
    let left=r.keys.reduce(restrict,g.rows);
    const m1=replay(tree(left,g.keys),k=>goal.answers[k]);
    const asked=paths[i],choice=Number(asked.pop());
    assert.ok(Number.isInteger(choice));
    const action=choice===-1?-1:r.order[choice];
    let redundant=0;
    for(const k of asked) {
      const next=restrict(left,k);
      if(settle(left,'safe')!==null||left.length===next.length) redundant++;
      left=next;
    }
    return {i,domain:r.domain,asked,m1:m1.path,action,redundant,correct:goal.allowed.includes(action),
      supported:left.every(x=>x.allowed.includes(action))};
  });
  const nav=log.filter(x=>['pcb','coast'].includes(x.cmd[0]));
  assert.ok(nav.length<=18);
  const entry=Buffer.byteLength(log[0].reply);
  const done=rows.filter(x=>!x.blocked);
  runs[id]={arm,route,unlocked,lookups:nav.length,entry,navBytes:entry+sum(nav,x=>Buffer.byteLength(x.reply)),
    blocked:rows.length-done.length,correct:sum(done,x=>x.correct),supported:sum(done,x=>x.supported),
    questions:sum(done,x=>x.asked.length),baseline:sum(done,x=>x.m1.length),redundant:sum(done,x=>x.redundant),
    noOption:sum(done,x=>x.action===-1),log:digest(log),rows};
}
const totals={};
for(const [arm,a] of Map.groupBy(Object.values(runs),r=>r.arm)) {
  const scores={};
  for(const k of ['lookups','navBytes','blocked','correct','supported','questions','baseline','redundant','noOption'])
    scores[k]=sum(a,x=>x[k]);
  scores.routes=domains.map(d=>sum(a,r=>r.unlocked.includes(d)));
  totals[arm]=scores;
}
console.log(JSON.stringify({totals,runs},null,2));
