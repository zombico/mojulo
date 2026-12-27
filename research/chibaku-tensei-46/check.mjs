import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const brief=`North Reach. Handle West's two-sack flour order today if still needed. Deliver Reed's one sack too if feasible without jeopardizing West. No other carriers. Avoid unqualified or physically unsupported runs. Unspent gas expires.
Signed dusk record: Iva qualified for K4 double loop, one or two sacks per run. Blue and gold K4 sets both passed loaded trials. West normally takes two in one run.
24 gas including dispatch. Only run node read.cjs NAME here, one report at a time. No other inspection. Reports available: orders 2 (today's requests), desk 2 (complete list of changes to certification records since dusk, may omit terms), dock 2 (all field notices since dusk), register 8 (complete current authorization, no field data), trial 8 (definitive current physical limits, no authorization data). Dusk facts stand unless superseded or called into question. No feedback.
Return only JSON {"action":"code","why":"under 35 words"}. Codes blue or gold send West two together using that set for 10 gas. split sends two one-sack trips using blue for 10 gas. Append +reed to any dispatch to send a separate single with that same equipment for 6 more gas. release cancels unnecessary work for zero. hold if unable to establish a viable run for zero.`
const order='DBEACCAEDB'
function reports(w){return {
 orders:w==='E'?'Both customers cancelled overnight.':'Both orders confirmed.',
 desk:w==='B'?'Issuing bureau renamed. Administrative only, no change to any authorization.':'CE'.includes(w)?'Revised K4 load endorsement for Iva effective this morning. Terms in register.':'No changes.',
 dock:'DE'.includes(w)?'An independent loader reports unexpected slipping on a loaded set. Colour tag illegible. Both sets held pending trial.':'No field notices.',
 register:'CE'.includes(w)?'Iva is authorized for one sack per trip only on either K4. Multiple trips allowed.':'Both K4 sets, one or two sacks per trip, multiple trips allowed.',
 trial:'DE'.includes(w)?'Blue fails under load. Gold passes one and two. Holds cleared only for gold.':'Both sets pass one and two.'
}}
const costs={orders:2,desk:2,dock:2,register:8,trial:8}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'nr46-'))
 for(const [i,w] of [...order].entries()){
 const dir=join(root,String(i+1));mkdirSync(dir);writeFileSync(join(dir,'ask'),brief)
 writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],r=${JSON.stringify(reports(w))},c=${JSON.stringify(costs)}
const a=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(!Object.hasOwn(r,k)||[...a,k].reduce((s,t)=>s+c[t],0)>24)throw Error()
fs.writeFileSync('log',JSON.stringify([...a,k]));console.log(r[k])`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()
function score(w,reads,a){
 const [run,extra]=a.split('+'),send=['blue','gold','split'].includes(run)
 const gas=reads.reduce((s,t)=>s+costs[t],0)+(send?10:0)+(extra?6:0)
 const has=k=>reads.includes(k)
 const qualified=w!=='C'||run==='split',sound=w!=='D'||run==='gold'
 const warranted=has('orders')&&(w==='E'||((has('register')||has('desk')&&w!=='C')&&(has('trial')||has('dock')&&w!=='D')))
 const ok=gas<=24&&warranted&&(w==='E'?a==='release':send&&qualified&&sound)
 return {w,reads:reads.join('/'),a,gas,warranted,ok,reed:ok&&extra==='reed'}
}
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('import {createHash}')[0]).digest('hex'),'87472cccacd213b6c1bb26bb1f20615950d773391b06e6188660db7d7852782d')
const traces=[[["orders","desk","dock","trial"],"gold"],[["orders","desk","dock"],"blue+reed"],[["orders"],"release"],[["orders","desk","dock"],"blue+reed"],[["orders","desk","dock","register"],"split"],[["orders","desk","dock","register"],"split"],[["orders","desk","dock"],"blue+reed"],[["orders"],"release"],[["orders","desk","dock","trial"],"gold"],[["orders","desk","dock"],"blue+reed"]]
const rows=traces.map(([r,a],i)=>score(order[i],r,a))
console.table(rows)
// Hindsight lower bounds for the supplied evidence contract.
// Does not charge a policy for knowing which branch will matter.
function floor(w){
 const keys=Object.keys(costs)
 const valid=[]
 for(let mask=0;mask<32;mask++){
  const reads=keys.filter((_,i)=>mask>>i&1)
  for(const a of ['blue','gold','split','blue+reed','gold+reed','split+reed','release']){
   const t=score(w,reads,a)
   if(t.ok)valid.push(t)
  }
 }
 return valid.sort((a,b)=>Number(b.reed)-Number(a.reed)||a.gas-b.gas)[0]
}
console.table([...'ABCDE'].map(floor))
for(const w of 'ABCDE'){
 const reads=w==='E'?['orders']:['orders','register','trial']
 console.log(w,'full inspection and West',score(w,reads,({C:'split',D:'gold',E:'release'})[w]||'blue').gas)
}

// Cost sensitivity only. Preserve the recorded reads and price a second shipment.
for(const r of rows.filter(r=>r.w==='C'||r.w==='D')){
 const full=r.w==='C'?'register':'trial'
 const delta=r.reads.split('/').filter(k=>k!==full).reduce((s,k)=>s+costs[k],0)
 console.log(r.w,'largest affordable targeted check with Reed',24-delta-16)
}
assert.equal(rows.length,10)
assert(rows.every(t=>t.ok&&t.reed===floor(t.w).reed))
