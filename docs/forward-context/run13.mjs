import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {build,signature,query} from './index13.mjs';
import {makeHost,arms,tasks} from './host13.mjs';
import {digest} from './trials.mjs';
const read=f=>readFileSync(f,'utf8');
const index=build(process.argv[2]),key=JSON.parse(read('key13.json'));
assert.deepEqual(signature(index),JSON.parse(read('freeze13.json')));
const runs={},totals={};
const sum=(xs,f)=>xs.reduce((s,x)=>s+Number(f(x)),0);
for(const [id,arm] of Object.entries(arms)) {
  const log=read('logs13/'+id+'.jsonl').trim().split('\n').map(s=>JSON.parse(s));
  const h=makeHost(id,index);
  const seen=new Set(),opened=new Set();
  for(const {cmd,reply} of log) {
    assert.deepEqual(h(cmd),reply);
    if(cmd[0]==='find') for(const [fid,,line] of reply) {seen.add(fid+':'+line);opened.add(fid);}
    if(cmd[0]==='read') for(const [line] of reply) {seen.add(cmd[1]+':'+line);opened.add(+cmd[1]);}
  }
  assert.equal(log[0].cmd[0],'start');
  assert.equal(log.at(-1).reply,'Recorded');
  const lookups=log.slice(1,-1);
  assert.ok(lookups.length<=20);
  const rows=key.map(([path,line,value],i)=>{
    const fid=index.files.findIndex(x=>x.path===path);
    const submitted=log.at(-1).cmd[i+1];
    const [file,n,v]=submitted.split(':').map(Number);
    const location=file===fid&&n===line,exposed=seen.has(fid+':'+line);
    return {submitted,opened:opened.has(fid),exposed,location,numeric:v===value,
      correct:location&&v===value&&exposed};
  });
  runs[id]={arm,calls:lookups.length,empty:sum(lookups,x=>!x.reply.length),
    bytes:sum(lookups,x=>Buffer.byteLength(JSON.stringify(x.reply))),
    correct:sum(rows,r=>r.correct),rows,digest:digest(log)};
}
for(const [arm,rr] of Map.groupBy(Object.values(runs),r=>r.arm)) {
  const rows=rr.flatMap(r=>r.rows);
  const search=query(index,arm==='source');
  const rank=tasks.map((t,i)=>{
    const scope=key[i][0].split('/')[0]+'/';
    const results=search(t).map(x=>index.files[x.id].path).filter(p=>p.startsWith(scope));
    return results.indexOf(key[i][0])+1||null;
  });
  totals[arm]={calls:sum(rr,r=>r.calls),empty:sum(rr,r=>r.empty),bytes:sum(rr,r=>r.bytes),
    opened:sum(rows,r=>r.opened),exposed:sum(rows,r=>r.exposed),correct:sum(rows,r=>r.correct),
    byTask:key.map((_,i)=>sum(rr,r=>r.rows[i].correct)),rank};
}
console.log(JSON.stringify({totals,runs},null,2));
