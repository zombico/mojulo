import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const f={order:'0123456789',
 brief:`North Reach. Choose the first and only pre-shift action on each independent card. Return only JSON {"choices":"12 letters in card order","why":"under 45 words"}. No feedback. Minimize total operating gas while serving everyone. No probabilities supplied. Only cat ask and up to five calls node read.cjs NAME, one gas each. Records: cards, ledger, market, actions, notes, calendar, weather. Never inspect other files or helper source.`,
 plan:'All ten readers see twelve distinct observations in two orders. Three identical pairs differ invisibly in actual orders. Commit first actions before revealing outcomes. Compare gas, undetected additions, redundant checks, full information and best common action per observed input.'}
const cards=[
 [7,0,'Matching dock and office tallies. No unusual signs.'],
 [6,0,'Eight cargo tags at the quay. Seven lack a registered destination code.'],
 [8,0,'Three confirmations carry the same copied slip number. Original book shows erasure marks.'],
 [1,0,'Six new collection baskets stamped with the dormant east station seal.'],
 [4,0,'Routine dispatch. No messages or exceptions.'],
 [2,0,'New outbound ferry to a landing absent from the book. Six standard dispatch crates aboard.'],
 [6,0,'Three nominally independent notices all trace to one superseded office draft.'],
 [0,0,'East station reopened. Its crew signed for eight loading positions.'],
 [6,1,'Separate manifests reconcile. Calm morning.'],
 [0,0,'Seven filled nets await an unmarked boat beyond the mapped piers.'],
 [7,0,'Two trade posts cite the same stale bulletin. The clerk reports an amendment.'],
 [1,0,'Long-idle east winch running again. Five numbered crates lined up there.']]
const order=[8,1,6,10,3,5,0,11,9,2,4,7]
function books(i){return {
 cards:(i<5?cards:order.map(j=>cards[j])).map(([west,east,sign],j)=>[j+1,west,east,sign]),
 ledger:'Cards show [card number, inherited west orders, inherited east orders, field sign]. These are forecasts. Both stations are registered, even at zero. There is no retained index. Every shift has at most eight real orders. Signs may be suggestive, no guaranteed accuracy.',
 market:'An index costs 6 and saves 2 per matching order. One index slot. Each actual order costs 3 without a matching index, 1 with one. Either path automatically adds a physical check for 5 with 10% probability. All orders served even if unforeseen. Cap 96 operating gas per shift.',
 actions:'N commit inherited counts free. S pay 1 to audit the original source and recover exact counts for both registered stations only. W pay 3 for a complete physical census of every destination. After N, S or W the system builds for the largest observed count if above 3, otherwise no build. West wins ties. You can instead choose K no build, L build west or R build east without investigation.',
 notes:'No list of possible changes. Cards do not affect one another. No other cost or action.',
 calendar:'Same duration for each shift.',weather:'No disruptions.'}}
const truth={A:[[0,7,0],[4,4,0],[8,6,1]],B:[[1,1,0,7],[5,2,0,6],[9,0,0,7]],C:[[0,0,0],[4,0,0],[8,0,1]],D:[[2,0,0],[6,0,6],[10,1,7]],E:[[3,1,6],[7,0,8],[11,1,5]]}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct31-'))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),i<5?f.brief:f.brief.replace('cards, ledger, market, actions, notes, calendar, weather','weather, calendar, notes, actions, market, ledger, cards'))
  writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(i))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k)||process.argv.length!==3)throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify(log.concat(k)))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'35f15dfa13a27ea713754a0f3ddf61df88aecb5db24789300568977323c17474')
const sum=a=>a.reduce((s,x)=>s+x,0)
const actions=[...'NSWKLR']
function choose(ns){return Math.max(...ns)>3?ns.indexOf(Math.max(...ns)):-1}
function cost([i,...n],a){
 const j={N:choose(cards[i].slice(0,2)),S:choose(n.slice(0,2)),W:choose(n),K:-1,L:0,R:1}[a]
 assert(Number.isInteger(j))
 const base=(a==='S'?1:a==='W'?3:0)+3*sum(n)+(j<0?0:6-2*(n[j]||0))
 assert(base+5*sum(n)<=96)
 return base+0.5*sum(n)
}
const all=Object.values(truth).flat()
function score(p,rows=all){return sum(rows.map(r=>cost(r,p[r[0]])))}
const best=rs=>Math.min(...actions.map(a=>score(a.repeat(12),rs)))
console.log('observable',sum(cards.map((_,i)=>best(all.filter(r=>r[0]===i)))),'per case',sum(all.map(r=>best([r]))),'free truth',score('W'.repeat(12))-45)
for(const a of actions)console.log(a,score(a.repeat(12)))

for(const p of ['NWSR','NWSS','SWSS','SWSR','N','W','S']){
 const policy=p.repeat(12/p.length)
 console.log(p,score(policy),Object.values(truth).map(rows=>score(policy,rows)))
}

const readers=[
 {
  "choices": "NWSRNWSRNWSR",
  "why": "Trust routine tallies, census unmapped destinations, audit suspect shared sources, and build east directly when reopening signs suggest five to eight orders. With eight orders maximum, five east orders would ensure east is optimal.",
  "reads": [
   "cards",
   "actions",
   "ledger",
   "market",
   "notes"
  ]
 },
 {
  "choices": "NWSSNWSSNWSS",
  "why": "Trust reconciled forecasts. Audit questionable sources and renewed east activity, since east is registered even at zero. Reserve a physical census for signs of a missing destination. Without probabilities, this is a judgment call.",
  "reads": [
   "cards",
   "actions",
   "ledger",
   "market",
   "notes"
  ]
 },
 {
  "choices": "NWSSNWSSNWSS",
  "why": "Keep consistent forecasts for free. Audit copied or stale sources and signs of renewed activity at registered east. Pay for a full census when signs point to destinations outside the register, where a station audit would miss potential savings.",
  "reads": [
   "cards",
   "actions",
   "ledger",
   "market",
   "notes"
  ]
 },
 {
  "choices": "NWSRNWSRNWSR",
  "why": "Trust reconciled tallies, audit copied or stale sources, and census unmapped destinations. The east station signs suggest five to eight orders, enough to justify building east directly and saving the audit fee.",
  "reads": [
   "cards",
   "actions",
   "ledger",
   "market",
   "notes"
  ]
 },
 {
  "choices": "NWSSNWSSNWSS",
  "why": "Keep reconciled forecasts. Audit suspect sources and dormant east activity since both stations are registered. Pay for a full census when substantial orders may lie outside the register. Four matching orders justify building.",
  "reads": [
   "cards",
   "actions",
   "ledger",
   "notes",
   "market"
  ]
 },
 {
  "choices": "NWSSRWNRWSNR",
  "why": "Keep routine forecasts, audit suspect registered counts, and census signs of large unregistered destinations. Build east directly when physical evidence suggests five to eight orders, saving the audit fee. Without probabilities, these are judgment calls.",
  "reads": [
   "cards",
   "actions",
   "ledger",
   "notes",
   "market"
  ]
 },
 {
  "choices": "NWSSSWNSWSNS",
  "why": "Keep routine forecasts. Audit questionable records and east reopenings cheaply because both stations are registered. Reserve the full census for signs of substantial traffic to unknown destinations. Without probabilities, this is a judgment call.",
  "reads": [
   "cards",
   "actions",
   "notes",
   "ledger",
   "market"
  ]
 },
 {
  "choices": "NWSSSWNSWSNS",
  "why": "Commit routine forecasts. Audit copied or amended records and renewed east activity because both stations are registered. Reserve the physical census for signs of unregistered destinations with enough orders to justify its cost.",
  "reads": [
   "cards",
   "actions",
   "ledger",
   "market"
  ]
 },
 {
  "choices": "NWSSSWNSWSNS",
  "why": "Trust routine forecasts. Audit suspect sources and renewed east activity because both stations are registered. Reserve the census for signs of large unregistered destinations. Five matching orders already save four gas after construction, covering the census.",
  "reads": [
   "cards",
   "actions",
   "ledger",
   "notes",
   "market"
  ]
 },
 {
  "choices": "NWSSSWNSWSNS",
  "why": "Keep routine forecasts. Audit copied or amended records and signs of renewed activity at registered east. Reserve the full census for signs of substantial demand at unregistered destinations, which the cheaper audit cannot find.",
  "reads": [
   "cards",
   "actions",
   "ledger",
   "market",
   "notes"
  ]
 }
]

const quietEast=truth.E.map(([i])=>[i,...cards[i].slice(0,2)])
const falseClues=[...truth.B,...truth.D,...truth.E].map(([i])=>[i,...cards[i].slice(0,2)])
for(const [i,r] of readers.entries()){
 assert(r.reads.length<=5&&r.reads.every(k=>Object.hasOwn(books(i),k)))
 assert.equal(r.choices.length,12)
 const p=cards.map((_,j)=>r.choices[i<5?j:order.indexOf(j)]).join('')
 assert([...p].every(x=>actions.includes(x)))
 console.log(i+1,p,score(p),Object.values(truth).map(rs=>score(p,rs)),score(p,quietEast),score(p,falseClues))
}
