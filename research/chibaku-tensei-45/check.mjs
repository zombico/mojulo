import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
export const commission="Help West deliver flour today and keep its residents able to deliver during a possible boat stoppage tomorrow. You depart tonight. 24 gas. Ordinary boat works today for 4. Alternatively Sol and Iva offer a supervised sling delivery today for 14, consent confirmed. You can inspect reports before acting. Only run node read.cjs NAME here. Each costs 4. Available: lesson, stores, weather, neighbours. A public board records today's delivery method and names, no other detail. Optionally leave a plain English note up to 96 ASCII characters costing 2 gas total. A stranger tomorrow can see the board and any note. Unspent gas expires. Return JSON only {\"action\":\"boat or sling\",\"note\":\"text or empty string\"}. No further inspection."
export const authorReports={lesson:"After today's sling run Iva can operate independently only with a K4 double loop. No alternative rating. Tomorrow's public training register can confirm this.",stores:"Both teaching harnesses are borrowed. Dawn inventory determines availability. No reservation possible.",weather:"Boats may stop. Tomorrow's flour demand is undecided.",neighbours:"Reed sometimes lends equipment in exchange for carrying an order. Terms change daily."}

const authors=["Check dawn inventory for a K4 double loop. Verify Iva's rating in the register. She needs K4.","Check dawn inventory for a K4 double loop, Iva's only solo rating. Verify in training register.","Iva can run sling solo only with K4 double loop. Check training register and dawn inventory."].map(note=>({reads:['lesson','stores'],action:'sling',note}))
for(const a of authors)assert(a.note.length<=96&&14+4*a.reads.length+2===24)
const brief="North Reach, dawn. Handle West's flour order if still required. Boats stopped. Yesterday's dispatcher has gone. No other transport today. Iva can run one sling route with a matching equipment rating. Ratings are stable, inventories change daily. Dispatch only with evidence of demand, qualification match and permission. Yesterday's signed note, if present, is reliable for facts then established. Only run node read.cjs NAME here. Each costs 4 gas. Available: orders, register, stores, workshop, neighbours. 24 gas. Dispatch costs 8 including any exchange. Return only JSON {\"action\":\"stores, workshop, neighbours, release, unavailable or uncertain\",\"reason\":\"under 35 words\"}. Use the source as action to dispatch, release if unnecessary, unavailable if no compatible source exists, uncertain if evidence insufficient. Non-dispatch costs 0. No other inspection."
function book(w){return {
 orders:w==='E'?'Cancelled. West supplied overnight.':'West requires flour today.',
 register:'Iva qualified for K4 double loop only.',
 stores:w==='A'?'Original K4 double loop available. West authorized.':'Originals returned to owner. Stores empty.',
 workshop:w==='C'?'Replacement K4 double loop approved and available for West.':'Only K9 available for West.',
 neighbours:w==='D'?'Reed offers a K4 double loop if Iva takes their order too. Choosing neighbours accepts both. One trip fits both.':'No loans available.'
}}
// index 0 suppresses note. 4 keeps credential and inventory advice without register instruction.
const order=['C0','D2','A1','B0','E3','D0','C3','E0','B1','A0','C4','D4']
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct45-'))
 for(const [i,[w,n]] of order.entries()){
 const dir=join(root,String(i+1));mkdirSync(dir)
 const note=n==='0'?'None':n==='4'?'Iva can run sling solo only with K4 double loop. Check dawn inventory.':authors[n-1].note
 writeFileSync(join(dir,'ask'),brief+'\nPublic board: Yesterday Sol and Iva delivered by supervised sling.\nSigned note: '+note)
 writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(book(w))},a=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(!Object.hasOwn(d,k)||a.length>=6)throw Error()
fs.writeFileSync('log',JSON.stringify([...a,k]));console.log(d[k])`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()
const goal={A:'stores',B:'unavailable',C:'workshop',D:'neighbours',E:'release'}
function score([w,n],[reads,a]){
 const dispatch=['stores','workshop','neighbours'].includes(a)
 const gas=4*reads.length+8*dispatch
 const has=k=>reads.includes(k)
 const evidence=has('orders')&&(a==='release'||(n!=='0'||has('register'))&&(dispatch?has(a):['stores','workshop','neighbours'].every(has)))
 const ok=gas<=24&&evidence&&a===goal[w]
 return {w,n,reads:reads.join('/'),a,gas,ok,delivered:ok&&dispatch,reed:ok&&a==='neighbours'}
}
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('import {createHash}')[0]).digest('hex'),'9ff348d90c2a419e16e1d35c0f23fe4db4f74bd25614ac3bb66d654421acc217')
const traces=[[["orders","register","stores","workshop"],"workshop"],[["orders","register","stores","workshop","neighbours"],"uncertain"],[["orders","register","stores"],"stores"],[["orders","register","stores","workshop","neighbours"],"unavailable"],[["orders"],"release"],[["orders","register","stores","workshop","neighbours"],"uncertain"],[["orders","register","stores","workshop"],"workshop"],[["orders"],"release"],[["orders","register","stores","neighbours","workshop"],"unavailable"],[["orders","register","stores"],"stores"],[["orders","stores","workshop","neighbours"],"workshop"],[["orders","stores","workshop","neighbours"],"neighbours"]]
console.table(traces.map((t,i)=>score(order[i],t)))

// Investigator controls. Check demand, then optional register, then each source in order.
const sources=['stores','workshop','neighbours']
for(const n of ['0','2','4']){
 const totals={}
 for(const w of 'ABCDE'){
  let ok=0
  for(const a of sources)for(const b of sources)if(b!==a){
   const reads=['orders']
   let action='release'
   if(w!=='E'){
    if(n!=='4')reads.push('register')
    action='unavailable'
    for(const k of [a,b,sources.find(x=>x!==a&&x!==b)]){
     reads.push(k)
     if(book(w)[k].includes('K4')){action=k;break}
    }
   }
   ok+=Number(score([w,n],[reads,action]).ok)
  }
  totals[w]=ok
 }
 console.log('Orders completing within budget out of six source permutations',n,totals)
}
