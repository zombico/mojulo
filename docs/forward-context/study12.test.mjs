import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {host12,draw} from './host12.mjs';
const root=process.env.STUDY12;
const cwd=fileURLToPath(new URL('.',import.meta.url));
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const trial=(title,f)=>test(title,{skip:!root},f);

trial('all eight gate masks filter menus and protect the answer channel',()=>{
  for(let mask=0;mask<8;mask++) {
    const h=host12('K1',root);
    assert.equal(h(['briefs']),'Submit route first');
    const route=['route',...(mask&1?['2975','2821']:['9925','2975']),
      ...(mask&2?['9934','8103']:['8103','9934']),
      ...(mask&4?['life.contact','surface.marks']:['surface.marks','life.contact'])];
    const result=h(route);
    const visible=h(['briefs']).split('\n').slice(1).map(s=>JSON.parse(s)[0]);
    const expected=draw.flatMap((d,i)=>mask&({Sunset:1,Survey:2,Expanded:4}[d.domain])?[i]:[]);
    assert.deepEqual(visible,expected);
    assert.equal(result.remaining,expected.length);
    assert.equal(h(route),'Route locked');
    const hidden=draw.findIndex((_,i)=>!expected.includes(i));
    if(hidden>=0) assert.match(h(['turn',hidden+'=kind']),/locked/);
  }
});
trial('independent hints and common operations',()=>{
  const [a,b,c]=['K1','F1','V1'].map(id=>host12(id,root)(['start']).split('\n'));
  assert.deepEqual(c,[a[0],a[1],b[1]]);
  assert.equal(a[0],b[0]);
  assert.doesNotMatch(b[1],/errand|event-bus|life\.contact|surface\.marks/);
});
trial('courier gate is one import beyond the rejected link',()=>{
  const h=host12('F1',root);
  assert.equal(h(['pcb','trace','9925','2821']).total,2);
  assert.equal(h(['pcb','out','2975']).rows[2][0],2821);
});
trial('lookup cap includes pages',()=>{
  const h=host12('K1',root);
  assert.equal(h(['pcb','locate','survey','--offset','11']).offset,11);
  for(let i=0;i<17;i++) assert.ok(h(['coast','orient']).domains);
  assert.equal(h(['pcb','orient']),'Discovery closed');
});
trial('all six transcripts reproduce the audit',()=>{
  assert.equal(execFileSync(process.execPath,['run12.mjs',root],{cwd,encoding:'utf8'}),read('study12.json'));
});
