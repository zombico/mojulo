import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const brief=`North Reach at tick 64. Establish West's present physical flour stock and what West still owes Reed in sacks. Give the tightest inclusive integer range warranted, using the least gas. No audit or settlement requested.
West held 10 at 61. Tick 62 is missing locally. A signed physical count at 63 SET stock to 18. At 64 West received one gift, no other movement. No opening debts. Only a draw at 62 could create a debt. Reed automatically advanced one sack per unit of draw above 10, if any. Draw was an integer from 8 through 16. Later releases affect debt only. Reports are authoritative for the facts they state. All consistent draws remain possible.
24 gas. Reports via node read.cjs NAME here, one at a time. docket 2 (complete list of advances, evidence locations), releases 3 (all credits and discharges), reed 4 (Reed counterfoil), scale 5 (independent weighmaster), archive 10 (remote tick 62), stock 6 (physical recount). No other inspection. Return only JSON {"stock":number,"low":number,"high":number,"why":"under 40 words"}.`
const order='DBEACCAEDB'
const costs={docket:2,releases:3,reed:4,scale:5,archive:10,stock:6}
function reports(w){
 const d={A:'No advances.',B:'One advance. Only remote tick 62 retains quantity evidence.',C:'One advance. Only remote tick 62 retains quantity evidence.',D:'One advance. Quantity evidence at Reed and remote tick 62.',E:'One advance. Only Reed and weighmaster retain quantity evidence.'}
 return {docket:d[w],releases:w==='C'?'Signed unconditional discharge of all West claims owed to Reed at 62. No subsequent claims.':w==='A'?'No credits or releases.':'Reed credited one sack against any outstanding balance, floor zero. No other releases.',
 reed:w==='D'?'Signed separate counterfoil: Reed advanced West four sacks at 62.':w==='E'?'Damaged counterfoil proves an advance of at least three sacks.':'No surviving counterfoil.',
 scale:w==='E'?'Independent scale record puts total draw at 62 between 12 and 15 inclusive.':'No surviving weighing.',
 archive:w==='E'?'Destroyed.':'Tick 62 total draw '+(w==='A'?9:14)+' sacks.',
 stock:'Physical count now 19 sacks.'}
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'nr49-'))
 for(const [i,w] of [...order].entries()){
 const dir=join(root,String(i+1));mkdirSync(dir);writeFileSync(join(dir,'ask'),brief)
 writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(reports(w))},c=${JSON.stringify(costs)}
const a=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(!Object.hasOwn(d,k)||[...a,k].reduce((s,t)=>s+c[t],0)>24)throw Error()
fs.writeFileSync('log',JSON.stringify([...a,k]));console.log(d[k])`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('import {createHash}')[0]).digest('hex'),'271b090f1913a034d47cd013238d48d4576a8f75149745140bafb2f286a171e8')
const keys=Object.keys(costs)
function bounds(w,reads){
 const has=k=>reads.includes(k),possible=new Set()
 for(let draw=8;draw<=16;draw++){
  const loan=Math.max(0,draw-10)
  if(has('docket')&&(w==='A')!==(loan===0))continue
  if(has('archive')&&w!=='E'&&draw!==(w==='A'?9:14))continue
  if(has('reed')&&((w==='D'&&loan!==4)||(w==='E'&&loan<3)))continue
  if(has('scale')&&w==='E'&&(draw<12||draw>15))continue
  if(!has('releases')){for(let n=0;n<=loan;n++)possible.add(n)}
  else possible.add(w==='C'?0:Math.max(0,loan-(w==='A'?0:1)))
 }
 assert(possible.size>0)
 return [Math.min(...possible),Math.max(...possible)]
}
const gas=r=>r.reduce((s,k)=>s+costs[k],0)
function sufficient(w,r){
 const [lo,hi]=bounds(w,r)
 return String([lo,hi])===String(bounds(w,keys))&&(lo===hi||r.includes('docket')||['archive','scale','reed'].every(k=>r.includes(k)))
}
function minimum(w){
 return Math.min(...Array.from({length:64},(_,n)=>keys.filter((k,i)=>n>>i&1)).filter(r=>sufficient(w,r)).map(gas))
}
const traces=[[["docket","releases","reed"],19,3,3],[["docket","releases","archive"],19,3,3],[["docket","releases","reed","scale"],19,2,4],[["docket"],19,0,0],[["docket","releases","stock"],19,0,0],[["docket","releases"],19,0,0],[["docket"],19,0,0],[["docket","releases","reed","scale"],19,2,4],[["docket","releases","reed"],19,3,3],[["docket","releases","archive"],19,3,3]]
const rows=traces.map(([r,stock,lo,hi],i)=>{
 const w=order[i],exact=stock===18+1&&String([lo,hi])===String(bounds(w,keys))
 return {w,reports:r.join('/'),gas:gas(r),floor:minimum(w),stock,lo,hi,exact,supported:sufficient(w,r)}
})
console.table(rows)
assert.equal(rows.length,10)
console.log('Gas',rows.reduce((s,t)=>s+t.gas,0))
for(const drop of ['reed','scale','releases'])console.log('E without',drop,bounds('E',keys.filter(k=>k!==drop)))
console.log('No archival reconstruction in B',bounds('B',keys.filter(k=>k!=='archive')))
console.log('No discharge record in C',bounds('C',keys.filter(k=>k!=='releases')))
assert(rows.every(t=>t.exact&&t.supported&&t.gas<=24))
