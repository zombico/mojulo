import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cases,groups,ops} from './machines.mjs';
import {packet,probes} from './prepare.mjs';
import {score,execute,shortest} from './score.mjs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
test('archived decisions reproduce with both views of canopy description',()=>{
 assert.deepEqual(score(),JSON.parse(readFileSync('results.json')));
 assert.equal(packet('birch'),packet('pine'));
 assert.equal(packet('palm'),packet('birch').replace('under reserved protection','under the fitted canopy or reserved lane'));
 for(const k in groups)assert.equal(readFileSync(k+'/blind.txt','utf8').trim().split('\n').length,4);
});
test('two solutions and two impossible configurations per request',()=>{
 for(let i=1;i<=4;i++){
 const m=Object.values(cases).filter(c=>c[0]===i);
 assert.equal(m.length,4);assert.equal(m.filter(shortest).length,2);
 }
});
test('all subsets agree with independently specified route families',()=>{
 const routes=[['RTGH','RUVGH'],['MBWD','MFPWD'],['CAFH','CXYFH'],['SRAJB','SRAL']];
 for(const [i,t] of ops.entries()){
 const ids=Object.keys(t);
 for(let mask=0;mask<2**ids.length;mask++){
 const letters=ids.filter((_,j)=>mask&(1<<j)).join('');
 const best=routes[i].filter(p=>[...p].every(c=>letters.includes(c))).sort((a,b)=>a.length-b.length)[0]??null;
 const m=[i+1,letters];assert.equal(shortest(m),best);
 if(best)assert.ok(execute(m,best));
 }
 }
});
test('wrong order, unavailable instructions and endpoint checks fail',()=>{
 for(const plan of ['TRGH','RUVGH','RTG','RTGJ','RTZ'])assert.equal(execute(cases.k7,plan),false);
 assert.equal(execute(cases.t1,'CAFN'),false);
});
