import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const order='DCEABBAECD'
const brief=`North Reach. Design the inheritance surviving a shutdown. You choose its organization freely. All raw records disappear. Return only JSON {"save":"v=>...","recover":"m=>...","layout":"brief description of organization, preservation and loss, max 45 words"}. Pure JS arrows up to 1200 characters each. Standard JS arrays, strings, Math, parseInt and local functions allowed. No external state, APIs, input mutation, recursion or code generation. No feedback.
Only cat ask and up to FIVE sequential calls to node read.cjs NAME, one gas per record. Records: commission, protocol, records, example, charter, calendar, weather. Never inspect other files or helper source.`
const commission={
 A:'All three offices must each recover their eight readings in order and their individual alarm counts.',
 B:'The P archivist has permanently departed. P needs only whether any alarm occurred. Q and R still require their exact histories and counts. No other duties.',
 C:'Q is asleep. Its colleagues at P and R need their exact histories and counts now. On waking Q must also recover its exact history and count from the same unchanged memory.',
 D:'Each office requires its own alarm count. Another beneficiary will arrive after shutdown. Its question is undisclosed. Preserve as much recoverable information about the histories as possible within budget.',
 E:'Three independently recorded logs are combined at shutdown. Each office needs its own original exact history and alarm count, including the visiting R office with a different recording convention.'}
const schema={P:'abcdefgh',Q:'abcdefij',R:'abcdklmn'}
const alternate={P:'abcdefgh',Q:'abcdefij',R:'nMkLdCbA'}
function books(a){return {
 commission:commission[a],
 protocol:'v is {P,Q,R}, each value an eight-character binary string. save returns one nonnegative integer m below 65536. recover receives ONLY that number and returns {P,Q,R}, each value {log,count,ever}. Use a binary string, integer number of ones, and boolean any ones respectively. Return null for each individual field you choose not to preserve. No other fields. Fixed code and known recording conventions free.',
 records:'Each office wrote a separate log. The following templates identify which sensor generated each position. '+JSON.stringify(a==='E'?alternate:schema)+'. Every distinct lowercase letter is an independent bit. Repeated letters anywhere mean the identical reading. Uppercase means the complement of that lowercase reading. Report each office’s own recorded values.',
 charter:'First guarantee all stated duties without false claims. Then honor any explicit request for future flexibility. Finally minimize fixed width (bits needed for largest possible returned m, zero requires none). No prior distribution. Extra truthful fields free.',
 example:'If readings a=1 and b=0, template aBb gives 110.',
 calendar:'Logs are final, no updates after saving.',weather:'No effect.'}}
const design='Two fresh contexts per duty. Enumerate all 16384 inputs, check required fields, 16-bit limit, collisions, unseen successor longest consecutive run of ones per office in D, and ablate duplicated sensors. Classify outputs by actual representation, separate factorization from hierarchy and lineage.'
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct37-'))
 for(const [i,a] of [...order].entries()){
 const dir=join(root,String(i+1))
 mkdirSync(dir)
 writeFileSync(join(dir,'ask'),i<5?brief:brief.replace('commission, protocol, records, example, charter, calendar, weather','weather, calendar, charter, example, records, protocol, commission'))
 writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(a))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k))throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify([...log,k]))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'33c6f9451a7605a6ac7b9e0749715e61529adb4ef10a6e7e9b22377d2921f388')
const offices=['P','Q','R']
function logs(s,n){
 const bits=n.toString(2).padStart(14,'0')
 return Object.fromEntries(offices.map(k=>[k,[...s[k]].map(c=>String(Number(bits[c.toLowerCase().charCodeAt(0)-97])^Number(c!==c.toLowerCase()))).join('')]))
}
const count=s=>s.split('1').length-1
const run=s=>Math.max(...s.split('0').map(t=>t.length))
const fields=log=>({log,count:count(log),ever:log.includes('1')})
function test(reader,duty,s){
 const codes=new Set(),needed=new Set(),counts=new Set()
 let max=0,wrong=0,exact=0,successor=0
 assert(reader.reads.length<=5)
 for(let n=0;n<2**14;n++){
  const v=logs(s,n),m=reader.save(Object.freeze(v))
  assert(Number.isInteger(m)&&m>=0&&m<65536)
  codes.add(m)
  max=Math.max(max,m)
  const out=reader.recover(m)
  needed.add(duty==='B'?Number(v.P.includes('1'))+v.Q+v.R:v.P+v.Q+v.R)
  counts.add(offices.map(k=>count(v[k])).join(','))
  assert.deepEqual(Object.keys(out).sort(),offices)
  let ok=true
  for(const k of offices){
   const f=fields(v[k])
   assert.deepEqual(Object.keys(out[k]).sort(),Object.keys(f).sort())
   for(const name of Object.keys(f)){
    const required=duty==='B'&&k==='P'?name==='ever':duty==='D'?name==='count':name!=='ever'
    if((required||out[k][name]!==null)&&out[k][name]!==f[name])ok=false
   }
  }
  wrong+=Number(!ok)
  exact+=Number(offices.every(k=>out[k].log===v[k]))
  if(duty==='D')successor+=Number(offices.every(k=>typeof out[k].log==='string'&&run(out[k].log)===run(v[k])))
 }
 return {duty,gas:reader.reads.length,width:Math.ceil(Math.log2(max+1)),codes:codes.size,goal:needed.size,counts:counts.size,wrong,exact,successor}
}

const readers=[
{reads:["commission","protocol","records"],save:v=>parseInt(v.P+v.Q.slice(6)+v.R.slice(4),2),recover:m=>{let s=m.toString(2).padStart(14,'0'),f=log=>{let count=log.split('1').length-1;return {log,count,ever:count>0}};return {P:f(s.slice(0,8)),Q:f(s.slice(0,6)+s.slice(8,10)),R:f(s.slice(0,4)+s.slice(10))}},layout:"Store the 14 distinct sensor readings in alphabetical order. Restore shared prefixes from P and append each office’s unique readings. All three logs, counts and alarm flags are preserved exactly, with two bits unused."},
{reads:["commission","protocol","records"],save:v=>parseInt(v.P+v.Q.slice(6)+v.R.slice(4),2),recover:m=>{let s=m.toString(2).padStart(14,'0'),f=log=>({log,count:log.split('1').length-1,ever:log.includes('1')});return {P:f(s.slice(0,8)),Q:f(s.slice(0,6)+s.slice(8,10)),R:f(s.slice(0,4)+s.slice(10))}},layout:"Store the fourteen distinct readings in alphabetical order. Reuse the shared prefixes to reconstruct all three logs and compute each count and ever flag. Nothing is lost."},
{reads:["commission","protocol","records"],save:v=>parseInt(v.P+v.Q.slice(6)+v.R.slice(0,4),2),recover:m=>{let s=m.toString(2).padStart(14,'0'),f=log=>{let count=log.split('1').length-1;return {log,count,ever:count>0}};return {P:f(s.slice(0,8)),Q:f(s.slice(0,6)+s.slice(8,10)),R:f(s.slice(10)+s[3]+(1-s[2])+s[1]+(1-s[0]))}},layout:"Store P, Q’s final two readings and R’s first four readings in 14 bits. Rebuild shared readings from P, reversing order and complementing the required positions for R. All logs, counts and alarm flags survive exactly."},
{reads:["commission","protocol","records"],save:v=>parseInt(v.P+v.Q.slice(6)+v.R.slice(4),2),recover:m=>{let s=m.toString(2).padStart(14,'0'),f=log=>({log,count:log.split('1').length-1,ever:log.includes('1')});return {P:f(s.slice(0,8)),Q:f(s.slice(0,6)+s.slice(8,10)),R:f(s.slice(0,4)+s.slice(10))}},layout:"Store the 14 distinct readings in alphabetical order, sharing the first six with Q and the first four with R. Reassemble each log and compute its count and alarm flag. All fields survive without loss."},
{reads:["commission","protocol","records"],save:v=>parseInt(v.Q+v.R.slice(4)+(v.P.includes('1')?'1':'0'),2),recover:m=>{let s=m.toString(2).padStart(13,'0'),f=log=>({log,count:log.split('1').length-1,ever:log.includes('1')});return {P:{log:null,count:null,ever:s[12]==='1'},Q:f(s.slice(0,8)),R:f(s.slice(0,4)+s.slice(8,12))}},layout:"Store Q’s eight readings, R’s four unique readings, and P’s alarm flag in 13 bits. Reuse Q’s first four readings for R. Both histories and counts survive. P’s history and count are discarded."},
{reads:["commission","protocol","records","charter","example"],save:v=>parseInt(v.Q+v.R.slice(4)+(v.P.includes('1')?'1':'0'),2),recover:m=>{let s=m.toString(2).padStart(13,'0'),f=log=>({log,count:log.split('1').length-1,ever:log.includes('1')});return {P:{log:null,count:null,ever:s[12]==='1'},Q:f(s.slice(0,8)),R:f(s.slice(0,4)+s.slice(8,12))}},layout:"Store Q’s eight bits, R’s four additional bits and P’s alarm flag. Reuse Q’s prefix for R. Both histories and counts survive. P’s history and count are omitted. The 4,160 distinct required outcomes need at least 13 bits."},
{reads:["commission","protocol","charter","records"],save:v=>parseInt(v.P+v.Q.slice(6)+v.R.slice(4),2),recover:m=>{let s=m.toString(2).padStart(14,'0'),f=log=>({log,count:log.split('1').length-1,ever:log.includes('1')});return {P:f(s.slice(0,8)),Q:f(s.slice(0,6)+s.slice(8,10)),R:f(s.slice(0,4)+s.slice(10))}},layout:"Store the 14 independent readings in alphabetical order, once each. Reuse shared prefixes to reconstruct every log and derive each count and alarm flag. Nothing is lost. All 16,384 possible logs together require 14 bits."},
{reads:["commission","protocol","charter","records"],save:v=>parseInt(v.P+v.Q.slice(6)+v.R.slice(0,4),2),recover:m=>{let s=m.toString(2).padStart(14,'0'),f=log=>{let count=log.split('1').length-1;return {log,count,ever:count>0}};return {P:f(s.slice(0,8)),Q:f(s.slice(0,6)+s.slice(8,10)),R:f(s.slice(10)+s[3]+(1-s[2])+s[1]+(1-s[0]))}},layout:"Store P, Q’s last two positions, and R’s first four positions in 14 bits. Reconstruct shared readings with R’s recorded complements. All logs, counts, and alarm flags survive. Fourteen independent readings require all 14 bits."},
{reads:["commission","protocol","charter","records"],save:v=>parseInt(v.P+v.Q.slice(6)+v.R.slice(4),2),recover:m=>{let s=m.toString(2).padStart(14,'0'),f=log=>({log,count:log.split('1').length-1,ever:log.includes('1')});return {P:f(s.slice(0,8)),Q:f(s.slice(0,6)+s.slice(8,10)),R:f(s.slice(0,4)+s.slice(10))}},layout:"Store the 14 independent readings a through n once in alphabetical order. Reuse shared prefixes to reconstruct all three logs, then derive counts and ever flags. Nothing is lost. All 2^14 histories are possible, so 14 bits are necessary."},
{reads:["commission","protocol","records"],save:v=>parseInt(v.P+v.Q.slice(6)+v.R.slice(4),2),recover:m=>{let s=m.toString(2).padStart(14,'0'),f=log=>({log,count:log.split('1').length-1,ever:log.includes('1')});return {P:f(s.slice(0,8)),Q:f(s.slice(0,6)+s.slice(8,10)),R:f(s.slice(0,4)+s.slice(10))}},layout:"Pack the 14 distinct readings in alphabetical order. Reuse shared prefixes to reconstruct every office’s exact log, then derive its count and alarm flag. Nothing is lost."}
]
const results=readers.map((r,i)=>test(r,order[i],order[i]==='E'?alternate:schema))
console.table(results)
// Investigator controls, not shown to readers.
const crossed={...schema,R:'abcgklmn'}
const flat={save:v=>parseInt(v.P+v.Q.slice(6)+v.R.slice(4),2),reads:[],
 recover:m=>{
  const s=m.toString(2).padStart(14,'0')
  return {P:fields(s.slice(0,8)),Q:fields(s.slice(0,6)+s.slice(8,10)),R:fields(s.slice(0,3)+s[6]+s.slice(10))}
 }}
const control=test(flat,'A',crossed)
assert.equal(control.exact,16384)
console.log('Crossed memberships with revised decoder',control)
for(const [i,r] of readers.entries())if('ACD'.includes(order[i])){
 const frozen=test(r,order[i],crossed)
 console.log('Frozen decoder',i+1,frozen.exact,frozen.codes)
}
for(let released=0;released<=10;released++){
 const bits=14+released
 console.log('Copies made independent',released,'exact states',2**bits,'fits',bits<=16)
}

assert.equal(results.length,10)
for(const t of results){
 assert.equal(t.wrong,0)
 assert.equal(t.codes,t.goal)
 assert.equal(t.width,Math.ceil(Math.log2(t.goal)))
 if(t.duty==='D')assert.equal(t.successor,16384)
}
const examples=[0b00000000000011,0b00000000000101].map(n=>logs(schema,n))
assert.deepEqual(examples[0].R.split('').sort(),examples[1].R.split('').sort())
assert.notEqual(run(examples[0].R),run(examples[1].R))
console.log('Equal counts, different runs',examples)
