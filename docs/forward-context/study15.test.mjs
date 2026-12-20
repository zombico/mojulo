import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import {load,designs} from './prepare15.mjs';
import {audit,adjacent,inspect} from './audit15.mjs';
const root=process.env.STUDY15,cwd=fileURLToPath(new URL('.',import.meta.url));
const trial=(s,f)=>test(s,{skip:!root},f);
const saved=JSON.parse(readFileSync(new URL('study15.json',import.meta.url)));
trial('all archived recommendations match the unchanged runtime',()=>{
 const output=JSON.parse(execFileSync(process.execPath,['run15.mjs',root],{cwd,encoding:'utf8'}));
 assert.deepEqual(output,saved);
 assert.equal(Object.keys(output.scores).length,6);
 for(const s of Object.values(output.scores)) {
   assert.ok(s.diagnosis&&s.viable&&s.unchanged&&s.loadPreserved&&s.minimal);
   assert.equal(s.candidateTrace,output.cases[s.name].after.trace);
 }
});
trial('both repairs pass a whole Pa and adjacent float check',async()=>{
 const {create,replayPatch}=await load(root);
 for(const [name,expected] of [['cedar',304111],['iris',311174]]){
   const {patch}=create(designs[name]);
   const pass=jointPa=>inspect(replayPatch,{...patch,jointPa}).pass;
   assert.ok(!pass(expected-1)&&pass(expected));
   const v=saved.cases[name].floating;
   assert.ok(pass(v)&&!pass(adjacent(v,-1)));
   assert.equal(saved.cases[name].plusOneKg,false);
 }
});
trial('changing the traveler or ignoring prior loss masks a failure',async()=>{
 const {create,replayPatch}=await load(root);
 const {patch}=create(designs.iris);
 assert.ok(inspect(replayPatch,{...patch,kg:85}).pass);
 const heavy=inspect(replayPatch,patch);
 assert.ok(heavy.finalStanding&&!heavy.pass);
 assert.deepEqual([heavy.loss,heavy.landing],[60,67]);
});
trial('unchanged saved heights at different loads, partial cut passes without an edit',async()=>{
 const {cases,sweep}=await audit(root);
 assert.equal(cases.cedar.terrain,cases.iris.terrain);
 assert.equal(cases.dune.roads,cases.iris.roads);
 assert.ok(cases.dune.before.pass);
 assert.equal(cases.dune.before.trace,cases.dune.after.trace);
 assert.ok(sweep.every(r=>r.pass===(r.mm<=714)));
});
trial('interactive view agrees with recorded replays for all controls',()=>{
 const html=execFileSync(process.execPath,['view15.mjs',root],{cwd,encoding:'utf8'});
 const script=html.split('<script>')[1].split('</script>')[0];
 const els={};
 const make=()=>({style:{},children:[],append(x){this.children.push(x)},setAttribute(k,v){this[k]=v}});
 const getElementById=id=>els[id]??=make();
 for(const [id,val] of Object.entries({mm:710,kg:103,pa:305000}))getElementById(id).value=val;
 runInNewContext(script,{document:{getElementById,createElement:make}});
 assert.equal(els.presets.children.length,5);
 for(const [i,b] of els.presets.children.entries()){
   b.onclick();
   assert.equal(els.status.textContent,i<2?'Support fails':'Seat holds');
 }
 els.presets.children[1].onclick();
 for(const r of saved.sweep){
   els.mm.value=r.mm;els.mm.oninput();
   assert.equal(els.status.textContent,r.pass?'Seat holds':'Support fails');
   assert.equal(els.grid.innerHTML.split('<i ').length-1,120);
 }
 for(const mm of Array.from({length:19},(_,i)=>706+i))
   for(const kg of [85,86,103,104])for(const pa of [300000,304110,304111,305000,311173,311174]){
     els.mm.value=mm;els.kg.value=kg;els.pa.value=pa;els.pa.oninput();
     assert.ok(!els.why.textContent.includes('NaN'));
   }
});
