import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {make14,operators,transfer} from './host14.mjs';
import {build} from './index13.mjs';
import {crossing} from './crossing14.mjs';
import {digest} from './trials.mjs';

const root=process.argv[2],read=f=>readFileSync(f,'utf8');
const {files}=build(root),run=await crossing(root);
const key=[['/rupa/ground.js',93],['/earth-03/support.mjs',63],['/sky-crossing/contact.mjs',36]];
const yes=b=>b?'H':'F';
const sum=(a,f)=>a.reduce((n,x,i)=>n+Number(f(x,i)),0);
const sessions={};
for(const id of Object.keys(operators)) {
  const host=await make14(id,root),seen=new Set();
  const log=read('logs14/'+id+'.jsonl').trim().split('\n').map(s=>JSON.parse(s));
  const trials=[],discovery=[];
  for(const {cmd,reply} of log) {
    const [op,a,...more]=cmd;
    assert.deepEqual(JSON.parse(JSON.stringify(host(cmd))),reply);
    if(['find','read','links','outline'].includes(op)) discovery.push(reply);
    if(op==='read'&&Array.isArray(reply))for(const [n] of reply)seen.add(a+':'+n);
    if(op==='find'&&Array.isArray(reply))for(const [fid,,n] of reply)seen.add(fid+':'+n);
    if(op==='run'&&typeof reply==='object') {
      const params=cmd.slice(1,4).map(Number);
      trials.push({params,held:reply.held,proof85:reply.proof85,
        heldRight:cmd[4]===yes(reply.held),proofRight:cmd[5]===yes(reply.proof85)});
    }
  }
  assert.equal(trials.length,4);
  assert.equal(log.at(-1).reply,'Recorded');
  const submitted=log.at(-1).cmd.slice(1);
  const sources=key.map(([suffix,line],i)=>{
    const [fid,n]=submitted[i].split(':');
    return !!files[fid]?.path.endsWith(suffix)&&+n===line&&seen.has(submitted[i]);
  });
  const pairs=[];
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++) {
    const diff=[0,1,2].filter(k=>trials[i].params[k]!==trials[j].params[k]);
    if(diff.length===1) pairs.push({factor:diff[0],i,j,reversal:trials[i].held!==trials[j].held});
  }
  const tests=transfer(id).map(args=>run(...args));
  const answer=tests.map(r=>yes(r.held)).join(''),proof=tests.map(r=>yes(r.proof85)).join('');
  const failure=tests.find(r=>r.failed);
  const compare=(v,w)=>sum([...v],(c,i)=>c===w[i]);
  sessions[id]={arm:operators[id][0],calls:discovery.length,bytes:sum(discovery,r=>Buffer.byteLength(JSON.stringify(r))),
    trials,pairs,submitted,sources,answer,proof,heldScore:compare(answer,submitted[3]),proofScore:compare(proof,submitted[4]),
    timing:+submitted[5]===failure.firstLost&&+submitted[6]===failure.firstMotion,
    archive:digest(log)};
}
const totals={};
for(const [arm,group] of Map.groupBy(Object.values(sessions),s=>s.arm)) {
  totals[arm]={calls:sum(group,s=>s.calls),bytes:sum(group,s=>s.bytes),sources:sum(group,s=>sum(s.sources,Boolean)),
    contrasts:sum(group,s=>new Set(s.pairs.map(p=>p.factor)).size),
    reversals:sum(group,s=>new Set(s.pairs.filter(p=>p.reversal).map(p=>p.factor)).size),
    predicted:sum(group,s=>sum(s.trials,t=>t.heldRight)),proofPredicted:sum(group,s=>sum(s.trials,t=>t.proofRight)),
    transfer:sum(group,s=>s.heldScore),proofTransfer:sum(group,s=>s.proofScore),timing:sum(group,s=>s.timing)};
}
const controls=[[0,85,300],[1,0,300],[1,85,300],[1,85,500]].map(args=>({args,...run('48-distance',.52,...args)}));
const challenges=['J','M','X'].map(id=>transfer(id).map(args=>({args,...run(...args)})));
console.log(JSON.stringify({totals,controls,challenges,sessions},null,2));
