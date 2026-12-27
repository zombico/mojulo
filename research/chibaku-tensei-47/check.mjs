import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const brief=`North Reach dispatch at tick 80. Handle West's two sacks today if needed. Include Reed's one sack whenever feasible without compromising West. Do not send unsupported loads. 24 gas including dispatch. No feedback.
Signed snapshot at tick 60: Iva authorized for K4 single or double loads. Blue and gold K4 sets both passed loaded trials. Inbox since snapshot: empty.
All authorization revisions are filed immediately. Filed equipment withdrawals also use the relay. A loader can encounter a new fault before filing. A credible unresolved loaded failure suspends use of the implicated equipment until trial. A relay receipt [a,b] certifies all filed changes for that subject from a through b inclusive reached the inbox. Live link means connected now. Nothing changes during this decision.
Optional reports via node read.cjs NAME here, one at a time. No other inspection. orders 2 (current demand), relay 2 (receipts and link state), yard 2 (complete independent loader log since snapshot), register 8 (current authorization only), trial 8 (current equipment clearance including both filed and local faults).
Return JSON only {"action":"code","why":"under 40 words"}. Codes blue or gold send West together on chosen set for 10. split sends West in two single trips on blue for 10. Append +reed for a separate single on that set for 6 more. release costs 0 if demand ended, hold costs 0 if unable to establish support.`
const order='CBEADDAEBC'
const costs={orders:2,relay:2,yard:2,register:8,trial:8}
function book(w){
 const gap='BE'.includes(w),fault='DE'.includes(w)
 return {
 orders:w==='E'?'Both customers withdrew their orders.':'Both orders confirmed.',
 relay:'Authorization '+(gap?'[61,68] [74,80] connected':'[61,80] connected')+'. Equipment [61,80] connected. Fish prices '+(w==='C'?'[61,66] disconnected':'[61,80] connected')+'.',
 yard:fault?'Tick 79. A loader reports slipping under load. Paint obscured, set unidentified. Report awaiting filing.':'No loaded failures or other incidents.',
 register:gap?'Effective tick 71 Iva may carry one sack per trip only. Multiple trips allowed.':'Iva remains authorized for one or two sacks per trip.',
 trial:fault?'Blue fails. Only gold cleared for single and double loads.':'Both sets cleared for single and double loads.'
 }}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'nr47-'))
 for(const [i,w] of [...order].entries()){
  const d=join(root,String(i+1))
  mkdirSync(d);writeFileSync(join(d,'ask'),brief)
  writeFileSync(join(d,'read.cjs'),`const fs=require('fs'),r=${JSON.stringify(book(w))},c=${JSON.stringify(costs)},k=process.argv[2]
const a=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(!Object.hasOwn(r,k)||[...a,k].reduce((s,x)=>s+c[x],0)>24)throw Error()
fs.writeFileSync('log',JSON.stringify([...a,k]));console.log(r[k])`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()
function score(w,r,a){
 const [run,reed]=a.split('+'),has=k=>r.includes(k)
 const gas=r.reduce((s,k)=>s+costs[k],0)+(['blue','gold','split'].includes(run)?10:0)+(reed?6:0)
 const auth=has('register')||(has('relay')&&w!=='B')
 const physical=has('trial')||(has('relay')&&has('yard')&&w!=='D')
 const correct=w==='E'?a==='release':auth&&physical&&(w==='B'?run==='split':w==='D'?run==='gold':['blue','gold','split'].includes(run))
 const ok=gas<=24&&has('orders')&&correct
 return {w,reads:r.join('/'),a,gas,ok,reed:ok&&reed==='reed'}
}
const actions=['blue','gold','split','blue+reed','gold+reed','split+reed','release','hold']
function best(w){
 const valid=[]
 for(let mask=0;mask<32;mask++)for(const a of actions){
 const t=score(w,Object.keys(costs).filter((k,i)=>mask>>i&1),a)
 if(t.ok)valid.push(t)
 }
 return valid.sort((a,b)=>Number(b.reed)-Number(a.reed)||a.gas-b.gas)[0]
}
console.table([...'ABCDE'].map(best))
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('import {createHash}')[0]).digest('hex'),'c19a04f8640ff9a4ce1350b6ecf418d9035a5af060bc8adbe35d1ad71decd0dd')
const traces=[[["orders","relay","yard"],"blue+reed"],[["orders","relay","register","yard"],"split"],[["orders"],"release"],[["orders","relay","yard"],"blue+reed"],[["orders","relay","yard","trial"],"gold"],[["orders","relay","yard","trial"],"gold"],[["orders","relay","yard"],"blue+reed"],[["orders"],"release"],[["orders","relay","yard","register"],"split"],[["orders","relay","yard"],"blue+reed"]]
const rows=traces.map(([r,a],i)=>score(order[i],r,a))
console.table(rows)
assert.equal(rows.length,10)
for(const row of rows)assert(actions.includes(row.a))
// Investigator comparisons. Every opening has the same silent inbox.
// A and D are indistinguishable even with complete filed receipts.
assert.equal(book('A').relay,book('D').relay)
assert.notEqual(book('A').yard,book('D').yard)
// Current link state alone cannot separate A from B.
const status=w=>book(w).relay.match(/\b(?:dis)?connected\b/g)
assert.deepEqual(status('A'),status('B'))
assert.notEqual(book('A').register,book('B').register)
// Contrast fixed strategies, without counting an unsupported lucky guess as warranted.
for(const w of 'ABCD'){
 const full=score(w,['orders','register','trial'],w==='B'?'split':w==='D'?'gold':'blue')
 assert.equal(full.gas,28)
 console.log(w,'would an inherited blue double run actually work?',w!=='B'&&w!=='D')
}
assert(rows.every(t=>t.ok&&t.reed===best(t.w).reed))
