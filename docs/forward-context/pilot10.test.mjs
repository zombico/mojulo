import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {digest} from './trials.mjs';
const cwd=fileURLToPath(new URL('.',import.meta.url));
const read=f=>JSON.parse(readFileSync(join(cwd,f),'utf8'));
const scores=read('study10.json'),draw=read('draw10.json');
test('recorded batch and menu permutations',()=>{
  assert.equal(scores.draw,digest(draw));
  assert.equal(scores.rows.length,draw.length);
  for(const r of draw) assert.deepEqual(r.order.toSorted((a,b)=>a-b),r.menu.map((_,i)=>i));
});
test('all three domains include immediate choices and questions',()=>{
  for(const s of Object.values(scores.stats)) {
    assert.ok(s.zero>0&&s.zero<s.n);
    assert.equal(s.supported,s.n);
  }
});
const fixture=process.env.FIXTURE09;
const run=(...args)=>JSON.parse(execFileSync(process.execPath,args,{cwd,encoding:'utf8'}));
test('replay and audit',{skip:!fixture},()=>{
  assert.deepEqual(run('pilot10.mjs','replay',fixture,'.'),scores);
  assert.deepEqual(run('audit10.mjs',fixture),read('audit10.json'));
});
test('lucky immediate choice fails the support check',{skip:!fixture},()=>{
  const dir=mkdtempSync(join(tmpdir(),'m2-'));
  try {
    const log=read('turns10.json');
    log[0][11]='11=0';
    log[1]=log[1].filter(x=>!x.startsWith('11='));
    writeFileSync(join(dir,'draw10.json'),JSON.stringify(draw));
    writeFileSync(join(dir,'turns10.json'),JSON.stringify(log));
    const r=run('pilot10.mjs','replay',fixture,dir).rows[11];
    assert.equal(r.correct,true);
    assert.equal(r.supported,false);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
