import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {host} from './host11.mjs';
import {readPCB,openPCB} from './pcb.mjs';
import {forwardContext} from './forward.mjs';
import {digest} from './trials.mjs';

const read=p=>readFileSync(p,'utf8');
const root=process.argv[2],board=readPCB(read(root+'/Mojulo-PCB.html'));
assert.equal(board.rev,'3b688c9ed04730010c71e4558fd048bda4c17d35');
const pcb=openPCB(board);
function link(a,b,target) {
  if(board.files[b]!==target) return false;
  try { return pcb({op:'in',id:b,budget:1e6}).rows.some(([id])=>id===Number(a)); }
  catch {return false;}
}
const sum=(arr,f)=>arr.reduce((n,r)=>n+f(r),0);
const results={};
for(const arm of 'ABCD') {
  const log=read('logs11/'+arm+'/log.jsonl').trim().split('\n').map(s=>JSON.parse(s));
  const run=host(arm,root,{historic:true}),turns=[];
  for(const {cmd,reply} of log) {
    const result=run(cmd);
    assert.equal(reply,typeof result==='string'?result:JSON.stringify(result),cmd.join(' '));
    if(cmd[0]==='turn'&&result.answers) turns.push(cmd.slice(1));
  }
  const get=op=>log.filter(r=>r.cmd[0]===op);
  assert.equal(get('route').length,1);
  const [,a,b,c,d,e,f]=get('route')[0].cmd;
  const routes=[link(a,b,'control/lib/graph/game/errand-mechanics.js'),
    link(c,d,'control/lib/graph/worlds/event-bus.js'),
    e==='life.contact'&&f==='surface.marks'&&forwardContext({op:'trace',id:e,to:f}).path.length===1];
  const calls=log.filter(r=>['drawer','pcb','coast'].includes(r.cmd[0]));
  const bytes=arr=>sum(arr,r=>Buffer.byteLength(r.reply));
  const temp=mkdtempSync(join(tmpdir(),'score11-'));
  try {
    writeFileSync(temp+'/draw10.json',read('draw10.json'));
    writeFileSync(temp+'/turns10.json',JSON.stringify(turns));
    const pilot=JSON.parse(execFileSync(process.execPath,['pilot10.mjs','replay',root+'/fixture07.json',temp]));
    assert.equal(pilot.draw,JSON.parse(read('study10.json')).draw);
    const {rows,stats}=pilot;
    results[arm]={route:[a,b,c,d,e,f],routes,lookups:calls.length,drawers:get('drawer').map(r=>r.cmd[1]),
      boardCalls:get('pcb').length,coastCalls:get('coast').length,
      startBytes:bytes(get('start')),drawerBytes:bytes(get('drawer')),navigationBytes:bytes(calls)+bytes(get('start')),
      replies:bytes(log),requests:sum(log,r=>Buffer.byteLength(r.cmd.join(' '))),
      questions:sum(rows,r=>r.asked.length),supported:sum(rows,r=>Number(r.supported)),
      correct:sum(rows,r=>Number(r.correct)),redundant:sum(rows,r=>r.redundant),
      stats,logDigest:digest(log),rows};
  } finally {rmSync(temp,{recursive:true,force:true});}
}
console.log(JSON.stringify(results,null,2));
