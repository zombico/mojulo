// Reuse 02's independent model and pixel checks. Score evidence *returned*
// to the recipient separately from anything the verifier can reopen.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {inspect} from '../understanding-02/verify.mjs';

async function audit(root,seat,build){
  const read=name=>readFileSync(resolve(root,seat,name),'utf8');
  const row=await inspect(root,seat,build);
  const seed=JSON.parse(read('seed-reply1.txt')).from;
  const log=JSON.parse(read('log.json'));
  const replies=log.map(({n,exit,argv})=>{
    if(exit)return {};
    try{
      const q=JSON.parse(argv.at(-1));
      return {work:(q.args??q).work,reply:JSON.parse(read('reply'+n+'.txt'))};
    }catch{return {}}
  });
  const edit=i=>replies[i].reply?.ok&&(replies[i].work?.move||replies[i].work?.set);
  const first=log.findIndex((c,i)=>c.turn===1&&edit(i));
  const last=log.findIndex((c,i)=>c.turn===2&&edit(i));
  assert(first>=0);
  const input=replies[first].reply.from;
  const intro=read('intro2.txt');
  const names=seat==='1'?['shipped','paperCost']:['visible.tower','visible.boat'];
  assert.deepEqual(intro.match(/work_[a-f0-9]{64}/g),[input]);
  for(const name of names)assert(!intro.toLowerCase().includes(name.split('.').at(-1).toLowerCase()));
  assert(intro.includes((6-log.filter(c=>c.turn===1).length)+' of six calls remain.'));
  const same=list=>Array.isArray(list)&&list.length===names.length&&names.every(n=>list.includes(n));
  const evidence=[];
  for(const [i,{work:w,reply:r}] of replies.entries()){
    if(log[i].turn!==2||!w||!r)continue;
    // Never score an echoed selection, generic instructions or a list of
    // measurements as evidence of a previous operator's intent.
    const before=last<0||i<last;
    const record=(source)=>evidence.push({call:i+1,source,before});
    if(before&&w.from===input&&!w.watch){
      const selection=r.savedWatch??r.watch;
      if(selection?.base===seed&&selection.edits===1&&same(selection.keep))record('saved watch');
      else if(w.seek&&!Object.hasOwn(w.seek,'keep')&&same(r.keep))record('inherited search');
    }
    if(i===last&&r.watchCheck){
      const proof=r.watchCheck;
      assert.equal(w.from,input);
      assert.equal(proof.base,seed);
      assert.equal(proof.edits,2);
      assert.equal(proof.verdict,'unchanged');
      assert(same([...proof.inherit,...proof.sameThisRun]));
      record('two-edit check');
    }
    if(w.ask?.need==='check'&&!w.ask.keep&&!w.ask.base&&r.form==='check'&&
       r.base===seed&&r.verdict==='unchanged'&&same([...r.inherit,...r.sameThisRun])){
      if(before&&w.from===input&&r.edits===1)record('incoming check');
      if(last>=0&&i>last&&w.from===replies[last].reply.from&&r.edits===2)record('two-edit check');
    }
  }
  const delivered=row.turns[0].saves[0];
  const persisted=delivered.fromOriginal&&same(delivered.reopened);
  return {...row,handoff:{persisted:!!persisted,identifiedBeforeEdit:!!persisted&&evidence.some(e=>e.before),
    receivedFullCheck:evidence.some(e=>e.source==='two-edit check'),evidence}};
}
const rows=[];
for(const [i,root] of process.argv.slice(2).entries()){
  for(const seat of ['1','2'])rows.push(await audit(root,seat,'03 run '+(i+1)));
}
console.log(JSON.stringify(rows,null,2));
