import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {host} from './host11.mjs';
const root=process.env.STUDY11;
const cwd=fileURLToPath(new URL('.',import.meta.url));
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const log=a=>read('logs11/'+a+'/log.jsonl').trim().split('\n').map(JSON.parse);
test('paired menus and independent discovery budgets',()=>{
  const briefs=a=>log(a).find(x=>x.cmd[0]==='briefs').reply;
  for(const a of 'ABCD') {
    assert.equal(briefs(a),briefs('A'));
    assert.ok(log(a).filter(x=>['pcb','coast','drawer'].includes(x.cmd[0])).length<=18);
    assert.equal(JSON.parse(log(a).at(-1).reply).remaining,0);
  }
});
test('all raw replies, routes and choices replay',{skip:!root},()=>{
  assert.equal(execFileSync(process.execPath,['run11.mjs',root],{cwd,encoding:'utf8'}),read('study11.json'));
});
test('the two blocked pages can now be reached',{skip:!root},()=>{
  const h=host('A',root);
  for(const [key,id,next] of [['out','3632',12],['locate','survey',11]]) {
    const q=['pcb',key,id];
    assert.equal(h(q).next,next);
    const page=h([...q,String(next)]);
    assert.equal(page.offset,next);
    assert.deepEqual(page,h([...q,'--offset',String(next)]));
    assert.ok(page.rows.length>0);
    assert.ok(page.rows.every(([i])=>i!==2821&&i!==8103));
  }
});
test('drawers deliver the same guidance as the compact arm',{skip:!root},()=>{
  const h=host('C',root);
  const answer=host('B',root)(['start']);
  for(const name of ['courier','radio','coast']) assert.ok(answer.includes(h(['drawer',name])));
});
