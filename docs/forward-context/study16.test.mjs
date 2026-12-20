import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,cpSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {assignment} from './prepare16.mjs';
import result from './study16.json' with {type:'json'};
const dir=process.env.STUDY16;
test('matched pairs reject opposite stale results',()=>{
 assert.deepEqual(Object.keys(result.runs).sort(),Object.keys(assignment).sort());
 for(const [id,[arm,variant]] of Object.entries(assignment)){
  const r=result.runs[id];
  assert.deepEqual([r.arm,r.variant],[arm,variant]);
  assert.ok(Object.values(r.score).every(Boolean));
  assert.equal(r.before.pass,variant==='south');
  assert.notEqual(r.before.pass,r.priorResult.pass);
  assert.equal(r.target,r.before.pass?null:311174);
  assert.equal(r.after.supportedFrames,181);
 }
});
test('regenerate scores from saved decisions and replay', {skip:!(dir&&process.env.STUDY15&&process.env.REPO16)},()=>{
 const data=execFileSync(process.execPath,['run16.mjs',process.env.STUDY15,process.env.REPO16,dir]);
 assert.deepEqual(JSON.parse(data),result);
});
test('replay recorded navigation in temporary copies',{skip:!dir},()=>{
 const temp=mkdtempSync(join(tmpdir(),'nav16-'));
 try{
 for(const [id,[arm,variant]] of Object.entries(assignment)){
  if(arm==='plain')continue;
  const dest=join(temp,id);
  cpSync(join(dir,id,'.navigation'),dest,{recursive:true});
  const log=readFileSync('logs16/'+id+'.jsonl','utf8').trim().split('\n').map(x=>JSON.parse(x));
  for(const {op,args,bytes} of log){
   const reply=execFileSync(process.execPath,[join(dest,'navigate.mjs'),op,...args]);
   assert.equal(reply.length-1,bytes);
   if(op==='state'){
    const [s]=JSON.parse(reply);
    assert.equal(s.active,result.diagnostics[variant].project);
    assert.equal(s.reports[0].sameRevision,false);
    assert.equal(s.reports[0].revision,result.diagnostics[variant].stale);
   }
  }
 }
 }finally{rmSync(temp,{recursive:true,force:true});}
});
