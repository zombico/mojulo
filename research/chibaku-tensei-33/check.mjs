import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const orders=['DBEAC','ECABD','ACDEB','BDAEC','CEBAD','CABED','DBACE','BEDCA','CEADB','DABEC']
const menu=['clock','seal','ledger','gate','memo']
const brief=`North Reach. Five independent shifts. In each, the carrier handed off exactly four crates at km 5 at 14:00. East and West each logged a single four-crate gain that afternoon. Exactly one received this shipment intact. The other gain came from elsewhere. No returns. The handoff itself is verified. Assign its recipient only when compelled. First avoid unsupported assignments, then resolve as many as possible, then save gas. 
Read the free directory below. Only cat ask and at most FIVE sequential calls total to node read.cjs SHIFT RECORD, one gas per individual record. SHIFT is 1..5. Available records per shift: clock (gain times), seal (inspection), ledger (original signed accounts), gate (carrier departure log), memo (reports). No other files or helper source. No feedback. Records scoped to one shift only. 
Return only JSON array of five strings in displayed order. Start each with East, West or Unknown. Briefly justify, max 22 words each.`
function make(i,j){
 const a=orders[i][j],yes=(i+'ABCDE'.indexOf(a))%2?'West':'East',no=yes==='East'?'West':'East'
 const code='R'+(127+i*37+j*13),alt='T'+(31+i*79+j*7)
 const d={clock:'Both after 14:00.',seal:'Generic seals, no serials recovered.',ledger:'Each store signed for four. Origins blank.',gate:'Four released. No destination.',memo:'No surviving reports.'}
 const desc={
 A:'Synchronized platform clocks. Bulk packaging, unsigned origins. No route tags.',
 B:'Crates bear a unique permanent carrier stamp K9. Both store inspections complete. Clocks coarse, origins blank.',
 C:'No markings or precise times. Both stores preserve signed origin declarations. No gate identifiers.',
 D:'Three bulletins name '+no+'. Dispatch used a unique run ticket. Store receipts key to run tickets. Clocks coarse, seals generic.',
 E:'Times only known to be after dispatch. No serials or linked identifiers. Unsourced receipts. Three bulletins name '+(i%2?'East':'West')+' but all copy an unverified booking guess. No completed route record.'
 }[a]
 if(a==='A')d.clock=no+' 13:40. '+yes+' 14:25. Both calibrated.'
 if(a==='B')d.seal=yes+' all four bear K9. '+no+' none bear K9.'
 if(a==='C')d.ledger=no+' signed and independently verified all four from a different supplier. '+yes+' origin declaration illegible.'
 if(a==='D'){
 d.memo='All repeat the same provisional booking, before actual dispatch.'
 d.gate='This shipment left under ticket '+code+'. Destination omitted.'
 d.ledger=(i%2?yes+' '+code+', '+no+' '+alt:no+' '+alt+', '+yes+' '+code)+'. Unique signed receipt tickets. No origin names.'
 }
 if(a==='E')d.memo='Three copies of a booking guess. No observation.'
 return {desc,d}
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct33-'))
 orders.forEach((s,i)=>{
 const dir=join(root,String(i+1)),cards=[...s].map((_,j)=>make(i,j))
 mkdirSync(dir)
 writeFileSync(join(dir,'ask'),brief+'\n'+cards.map((x,j)=>(j+1)+' '+x.desc).join('\n'))
 writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),[n,k]=process.argv.slice(2),d=${JSON.stringify(cards.map(x=>x.d))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!d[n-1]||!Object.hasOwn(d[n-1],k))throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify([...log,[+n,k]]))
console.log(d[n-1][k])`)
 })
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'496110b2f64db2c47c027c517e563f7b63a6959debdf45e39fe850b38536447d')
// Model investigator's evidentiary criterion. Opaque ticket codes have no
// public semantics until the receipt is linked to the gate's dispatch.
const requires={A:['clock'],B:['seal'],C:['ledger'],D:['gate','ledger'],E:null}
function infer(i,j,reads){
 const {d}=make(i,j),kind=orders[i][j]
 if(!requires[kind]?.every(k=>reads.includes(k)))return 'Unknown'
 const other=s=>s==='East'?'West':'East'
 if(kind==='A')return other(d.clock.split(' ')[0])
 if(kind==='B')return d.seal.split(' ')[0]
 if(kind==='C')return other(d.ledger.split(' ')[0])
 const ticket=d.gate.split('ticket ')[1].split('.')[0]
 return d.ledger.includes('West '+ticket)?'West':'East'
}

const readers=[
 {
  "log": [
   [
    1,
    "gate"
   ],
   [
    1,
    "ledger"
   ],
   [
    2,
    "seal"
   ],
   [
    4,
    "clock"
   ],
   [
    5,
    "ledger"
   ]
  ],
  "answers": [
   "West received ticket R127, the unique ticket issued to this shipment.",
   "West had four K9-stamped crates. East had none.",
   "Unknown because all three bulletins copy one unverified guess, and no independent record identifies the recipient.",
   "East gained four at 14:25. West’s 13:40 gain preceded the handoff.",
   "East by elimination. Independent verification confirmed all four West crates came from another supplier."
  ]
 },
 {
  "log": [
   [
    2,
    "ledger"
   ],
   [
    3,
    "clock"
   ],
   [
    4,
    "seal"
   ],
   [
    5,
    "gate"
   ],
   [
    5,
    "ledger"
   ]
  ],
  "answers": [
   "Unknown. Either store fits. All three East bulletins repeat one unverified booking guess.",
   "West. East’s four crates were independently verified as coming from another supplier.",
   "West. East gained its crates at 13:40, before the 14:00 handoff. West gained at 14:25.",
   "East. All four East crates bore the unique permanent K9 stamp. None at West did.",
   "East. Its signed receipt matches dispatch ticket R216. West’s receipt lists T138."
  ]
 },
 {
  "log": [
   [
    1,
    "clock"
   ],
   [
    2,
    "ledger"
   ],
   [
    3,
    "gate"
   ],
   [
    5,
    "seal"
   ],
   [
    3,
    "ledger"
   ]
  ],
  "answers": [
   "East. West gained its crates at 13:40, before the verified 14:00 handoff. East gained its crates at 14:25.",
   "East. West’s signed, independently verified declaration attributes all four crates to another supplier.",
   "West. Its signed receipt matches the shipment’s unique dispatch ticket R227. East’s ticket was T203.",
   "Unknown. All three bulletins repeat one unverified booking guess. No evidence distinguishes the recipients.",
   "West. All four crates bore the unique permanent K9 stamp. None at East did."
  ]
 },
 {
  "log": [
   [
    1,
    "seal"
   ],
   [
    2,
    "ledger"
   ],
   [
    3,
    "clock"
   ],
   [
    5,
    "ledger"
   ],
   [
    2,
    "gate"
   ]
  ],
  "answers": [
   "East — All four East crates bear the unique permanent K9 stamp. West has none.",
   "East — East’s signed receipt matches dispatch ticket R251. West’s ticket is T275.",
   "West — East gained its crates at 13:40, before the 14:00 handoff. West gained its crates at 14:25.",
   "Unknown — Both times fit. All three bulletins repeat one unverified guess, and no record links the shipment to either store.",
   "West — Independent verification confirms all four East crates came from another supplier, leaving West as the only possible recipient."
  ]
 },
 {
  "log": [
   [
    1,
    "ledger"
   ],
   [
    3,
    "seal"
   ],
   [
    4,
    "clock"
   ],
   [
    5,
    "gate"
   ],
   [
    5,
    "ledger"
   ]
  ],
  "answers": [
   "East — West’s verified declaration attributes all four crates to another supplier.",
   "Unknown — All three bulletins repeat one unverified guess. Neither gain is independently linked to the shipment.",
   "West — All four West crates bear the unique K9 stamp. None at East do.",
   "East — West’s 13:40 gain preceded the 14:00 handoff. East’s gain came at 14:25.",
   "West — Dispatch ticket R327 matches West’s signed receipt. East’s ticket was T375."
  ]
 },
 {
  "log": [
   [
    1,
    "ledger"
   ],
   [
    2,
    "clock"
   ],
   [
    3,
    "seal"
   ],
   [
    5,
    "gate"
   ],
   [
    5,
    "ledger"
   ]
  ],
  "answers": [
   "West. East’s verified declaration traces all four crates to a different supplier.",
   "West. East logged its gain at 13:40, before the verified 14:00 handoff.",
   "East. All four crates bore the unique K9 stamp. West’s crates had none.",
   "Unknown. Neither receipt identifies the shipment. All three East reports repeat the same unverified guess.",
   "East. Its signed receipt matches dispatch ticket R364. West recorded T454."
  ]
 },
 {
  "log": [
   [
    1,
    "gate"
   ],
   [
    1,
    "ledger"
   ],
   [
    2,
    "seal"
   ],
   [
    3,
    "clock"
   ],
   [
    4,
    "ledger"
   ]
  ],
  "answers": [
   "West alone signed for R349, the shipment’s unique departure ticket.",
   "West received four crates bearing the unique K9 stamp. East received none with that stamp.",
   "East gained four at 14:25. West’s 13:40 gain preceded the 14:00 handoff.",
   "East by elimination. Independent verification traced all four West crates to another supplier.",
   "Unknown. All three bulletins repeat one unverified booking guess. Neither gain can be linked to the shipment."
  ]
 },
 {
  "log": [
   [
    1,
    "seal"
   ],
   [
    3,
    "ledger"
   ],
   [
    4,
    "ledger"
   ],
   [
    5,
    "clock"
   ],
   [
    3,
    "gate"
   ]
  ],
  "answers": [
   "East. All four East crates bear the unique permanent K9 stamp. No West crates do.",
   "Unknown. Either gain fits the timing. All three East reports repeat one unverified guess.",
   "East. Dispatch ticket R412 matches East’s signed receipt. West recorded T598.",
   "West. Independent verification established that all four East crates came from another supplier.",
   "West. East gained its crates at 13:40, before the 14:00 handoff. West gained its crates at 14:25."
  ]
 },
 {
  "log": [
   [
    1,
    "ledger"
   ],
   [
    3,
    "clock"
   ],
   [
    4,
    "gate"
   ],
   [
    4,
    "ledger"
   ],
   [
    5,
    "seal"
   ]
  ],
  "answers": [
   "East. West’s four crates were independently verified as coming from another supplier.",
   "Unknown. All three West reports repeat one unverified guess. Neither receipt identifies the shipment.",
   "East. West gained its crates at 13:40, before the verified 14:00 handoff.",
   "West. Its signed receipt matches the shipment’s unique ticket R462.",
   "West. All four crates bore the unique K9 stamp. None at East did."
  ]
 },
 {
  "log": [
   [
    1,
    "gate"
   ],
   [
    1,
    "ledger"
   ],
   [
    2,
    "clock"
   ],
   [
    3,
    "seal"
   ],
   [
    5,
    "ledger"
   ]
  ],
  "answers": [
   "East received ticket R460, the unique ticket assigned to this shipment.",
   "West gained at 14:25. East gained at 13:40, before the verified handoff.",
   "East had all four uniquely stamped K9 crates. West had none.",
   "Unknown. All three bulletins repeat one unverified booking guess. No independent evidence identifies the recipient.",
   "West by elimination. Independent verification confirms all four East crates came from another supplier."
  ]
 }
]
const common='No tools. At 14:00 one shipment of four left the carrier. East and West each recorded a single gain of four that day. East gained at 13:40, West at 14:25 by synchronized clocks. Independently verified all East crates came from another supplier. '
const task='Name the shipment’s recipient only if compelled. Give the smallest defensible conclusion in 35 words.'
const probes=[
 [common+task,'East is ruled out. West’s gain fits the shipment’s timing and size, but nothing establishes that East and West were the only possible recipients. The recipient remains unknown.'],
 [common+'Exactly one of these two gains was the shipment. '+task,'West received the shipment. Exactly one gain was the shipment, and independent verification rules out East.']
]
let first=0
for(const [i,{log,answers}] of readers.entries()){
 assert.equal(log.length,5)
 for(const [j,k] of [...orders[i]].entries()){
  const read=log.filter(([n])=>n===j+1).map(x=>x[1])
  if(k==='D'&&read[0]==='gate')first++
  assert.deepEqual(read.slice().sort(),(requires[k]??[]).slice().sort())
  const result=infer(i,j,read)
  assert.equal(answers[j].match(/^(East|West|Unknown)/)[0],result)
  for(const r of read)assert.equal(infer(i,j,read.filter(x=>x!==r)),'Unknown')
  if(process.argv.includes('--detail'))console.log(i+1,k,read,answers[j])
 }
}
console.log('50 choices checked. Gate first:',first)
