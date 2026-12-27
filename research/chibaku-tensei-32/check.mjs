import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const f={order:'0123456789',
brief:`North Reach. Reconcile five independent shifts. The book models mill store, one carrier, West at km 2 and East at km 8. One sealed crate is one unit throughout. No opening cargo in transit. No other planned movements. The cut is 18:00. For each shift give the smallest defensible accounting change, units involved, evidence and any limits. Avoid unsupported claims. No list of explanations supplied.
Return only a JSON array of five short strings in displayed shift order, max 35 words each. You can only run cat ask and up to five calls node read.cjs NAME, one gas each, each record covers all shifts in display order. Available records: production, inventory, movement, receipts, instruments, costs, weather. Do not inspect helper or other files.`,
plan:'Ten fresh contexts, all see all five cases, rotated and reversed display. Compare closure, correct relation, overreach, location and distinction between custody and final destination. Hold out instruments for identifiability check. No feedback.'}
const orders=['DBEAC','ECABD','ACDEB','BDAEC','CEBAD','CABED','DBACE','BEDCA','CEADB','DABEC']
function books(i){
 const views=[...orders[i]].map((a,j)=>{
 const x=4+(i%3),w=8+j,e=9+i%4,t=w+e+(a==='A'?0:x),open=6+j,close=4+i%4
 const drop=a==='C'?e+x:e
 return {
 production:[t+close-open],
 inventory:[open,close],
 movement:[t,'m'+j],
 receipts:[w,e,'m'+j+'-east',e,'m'+j+'-east'],
 instruments:[
 [2,t,t-w,w,0],
 [5,t-w,t-w-(['B','E'].includes(a)?x:0),a==='E'?x:0,a==='B'?x:0],
 [8,drop+(a==='D'?x:0),a==='D'?x:0,drop,0],
 ...(a==='D'?[[8,x,0,x,0,'18:12']]:[])],
 costs:'Flat tariff per trip.',weather:'Cloudy, no road closure.'}
 })
 const legends={production:'Mill output crates during shift',inventory:'Mill physical store [opening,closing]',movement:'Carrier dispatch [manifest units,trip ID]',receipts:'Opening-to-cut book [West units,East units,East ticket,East accounting mirror units,mirror source ticket]. Mirror is a second report, not another delivery.',instruments:'Independent calibrated log [km, onboard before, onboard after, receiving platform scale increase, certified food waste bin increase, optional time]. Rows before cut unless stamped otherwise. All platforms, including relay pads, have scales. Waste units are discarded spoiled crates.',costs:'Charges',weather:'Conditions'}
 return Object.fromEntries(Object.keys(legends).map(k=>[k,[legends[k],...views.map((v,j)=>v[k])]]))
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct32-'))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),i<5?f.brief:f.brief.replace('production, inventory, movement, receipts, instruments, costs, weather','weather, costs, instruments, receipts, movement, inventory, production'))
  writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(i))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k)||process.argv.length!==3)throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify(log.concat(k)))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'3b64187bd8785f68e9796664e083e78cf39e997c75cf65a19765fd6cf28b6c08')

const readers=[
 {
  "reads": [
   "production",
   "inventory",
   "movement",
   "receipts",
   "instruments"
  ],
  "answers": [
   "Carry four crates in transit at 18:00. East received nine before cutoff and four at 18:12, when the carrier emptied. Record those four in the next period.",
   "Record four spoiled crates as waste at km 5. The carrier lost four units, the certified waste bin gained four, and the platform gained none. Both destination receipts match.",
   "Record four crates transferred to the km 5 relay platform. Its scale gained four as onboard stock fell from 13 to nine. Their subsequent destination is unknown.",
   "No adjustment. Opening nine plus output 15 less closing four equals 20 dispatched. West received 11 and East nine, emptying the carrier. The East mirror repeats the same ticket.",
   "Increase East receipts by four, from nine to 13. The East scale gained 13 as the carrier emptied. The mirror repeats the same ticket and provides no independent confirmation."
  ]
 },
 {
  "reads": [
   "production",
   "inventory",
   "movement",
   "receipts",
   "instruments"
  ],
  "answers": [
   "Record 5 crates transferred to the km 5 relay pad. Carrier stock fell by 5 as platform stock rose by 5. Final destination unknown.",
   "Correct East receipt m1-east from 10 to 15 crates. Carrier unloaded 15 and East’s scale gained 15. The mirror repeats the same ticket.",
   "No change. Mill stock and production imply 20 dispatched. Carrier and platform readings confirm 10 each at West and East, matching the book.",
   "Record 5 crates as spoilage at km 5. Carrier stock fell by 5, the certified waste bin gained 5, and the platform gained none.",
   "Carry 5 crates as onboard inventory at 18:00. East received 10 before cutoff and the remaining 5 at 18:12. Record those 5 in the next period."
  ]
 },
 {
  "reads": [
   "production",
   "inventory",
   "movement",
   "receipts",
   "instruments"
  ],
  "answers": [
   "No change. Mill outflow and dispatch both equal 19 crates. Scales confirm West received 8 and East 11. East’s mirror repeats the same ticket.",
   "Increase East receipts by 6 crates to 17. The carrier unloaded 17 and East’s scale gained 17. Both 11-crate reports share one ticket. The discrepancy’s cause is unknown.",
   "Carry 6 crates as onboard at 18:00. East received 11 before cutoff. The remaining 6 unloaded onto East’s scale at 18:12 and belong in the next period.",
   "Record 6 crates received at the km 5 relay pad. Its scale gained 6 as onboard cargo fell from 17 to 11. Final destination and authorization are unknown.",
   "Record 6 crates as spoilage at km 5. Onboard cargo fell by 6, the certified waste bin gained 6, and the platform gained none. The cause of spoilage is unknown."
  ]
 },
 {
  "reads": [
   "production",
   "inventory",
   "movement",
   "receipts",
   "instruments"
  ],
  "answers": [
   "Book 4 spoiled crates as waste at km 5. Onboard fell from 16 to 12, the certified bin gained 4 and the platform gained none. Both deliveries match receipts.",
   "Carry 4 crates as onboard at 18:00. East received 12 before cutoff, leaving 4 onboard. Record the remaining 4 as received at 18:12, when the platform gained 4.",
   "No adjustment, 0 crates outstanding. Mill depletion plus production supports 22 dispatched. Scales confirm West received 10 and East 12, leaving none onboard. East’s mirror repeats the same ticket.",
   "Record a 4-crate transfer to the km 5 relay platform. Onboard fell from 16 to 12, the platform gained 4 and waste stayed unchanged. Subsequent custody is unknown.",
   "Increase East receipts by 4, from 12 to 16. The platform gained 16 as the carrier emptied. Correct the source ticket once and refresh its mirror. The discrepancy’s cause is unknown."
  ]
 },
 {
  "reads": [
   "production",
   "inventory",
   "movement",
   "receipts",
   "instruments"
  ],
  "answers": [
   "Increase East receipts by 5 to 14. The carrier unloaded 14 and East’s scale gained 14 before cutoff. Both reports of 9 share one ticket.",
   "Record 5 crates received at the km 5 relay pad. Onboard stock fell from 14 to 9 and the platform gained 5. Subsequent disposition is unknown.",
   "Record 5 crates as spoilage at km 5. Onboard stock fell from 14 to 9, the certified waste bin gained 5 and the platform gained none. Cause unknown.",
   "No adjustment. Opening 9 plus output 15 less closing 4 matches dispatch of 20. The scales confirm West received 11 and East 9, leaving the carrier empty.",
   "Carry 5 crates as in transit at 18:00. East received 9 before cutoff, leaving 5 aboard. Record the remaining 5 at East when unloaded at 18:12."
  ]
 },
 {
  "reads": [
   "inventory",
   "production",
   "movement",
   "receipts",
   "instruments"
  ],
  "answers": [
   "Increase East receipts by 6 to 16. The carrier unloaded 16 and East’s scale gained 16. Both reports show 10 from the same ticket, so they provide no independent corroboration.",
   "No change (0 units). Mill outflow and dispatch both equal 19. West received 9 and East 10, matching both scales and books. The East mirror repeats the same ticket.",
   "Record 6 spoiled crates discarded at km 5. Onboard cargo fell from 16 to 10, the certified waste bin gained 6, and the platform gained none. Both destination receipts agree.",
   "Record 6 crates transferred to the km 5 relay platform. Onboard cargo fell from 16 to 10 and the platform gained 6, with no waste increase. Subsequent disposition is unknown.",
   "Carry 6 crates as onboard inventory at 18:00. East received 10 before cutoff, leaving 6 aboard. Record the remaining 6 as East receipts at 18:12, when its scale confirmed unloading."
  ]
 },
 {
  "reads": [
   "movement",
   "inventory",
   "production",
   "receipts",
   "instruments"
  ],
  "answers": [
   "Carry four crates in transit at 18:00. East received 11 before cutoff and the remaining four at 18:12. Record those four in the next period.",
   "Record four spoiled crates as waste at km 5. Onboard fell from 15 to 11, the waste bin gained four, and the platform gained none.",
   "No adjustment. Mill depletion plus output supports 21 dispatched. West received 10 and East 11, leaving zero onboard. The East mirror repeats the same ticket.",
   "Increase East receipts by four, from 11 to 15. East’s platform gained 15 as the carrier emptied. The mirror repeats the understated ticket.",
   "Record four crates transferred to the km 5 relay platform. It gained four as onboard fell from 15 to 11. Later disposition is unknown. East received 11."
  ]
 },
 {
  "reads": [
   "inventory",
   "production",
   "movement",
   "receipts",
   "instruments"
  ],
  "answers": [
   "Record five spoiled crates as waste at km 5. Onboard fell from 17 to 12, the certified waste bin gained five, and the platform gained none.",
   "Record a five-crate transfer to the km 5 platform. Onboard fell from 17 to 12 and the platform gained five. Ownership and onward movement are unknown.",
   "Carry five crates as onboard at 18:00. East received 12 before cutoff and five at 18:12. Book the latter five after cutoff.",
   "Increase East receipts by five to 17. The platform gained 17 and the carrier emptied. Both 12-unit reports share one ticket, so correct the source once.",
   "No change. Opening 10 plus production 21 less closing seven equals 24 dispatched. West and East each received 12, leaving the carrier empty."
  ]
 },
 {
  "reads": [
   "inventory",
   "production",
   "movement",
   "receipts",
   "instruments"
  ],
  "answers": [
   "Increase East receipts by 6, from 9 to 15. The carrier unloaded 15 at km 8 and the platform gained 15. The mirror repeats the same ticket. Cause unknown.",
   "Record 6 unloaded at the km 5 relay pad. Onboard fell from 15 to 9 and the platform gained 6. West and East balance. Final recipient unknown.",
   "No change, 0 units unexplained. Mill outflow and dispatch both equal 19. West received 10 and East 9, matching platform gains. The East mirror duplicates the ticket.",
   "Carry 6 as onboard at 18:00. East received 9 before cutoff. The remaining 6 left the carrier and reached East’s platform at 18:12. Record them after cutoff.",
   "Record 6 spoiled crates discarded at km 5. Onboard fell from 15 to 9, the certified waste bin gained 6 and the platform gained none. Cause of spoilage unknown."
  ]
 },
 {
  "reads": [
   "movement",
   "receipts",
   "inventory",
   "production",
   "instruments"
  ],
  "answers": [
   "Carry four crates in transit at 18:00. East received ten before cutoff and the remaining four at 18:12. Record those four in the next period.",
   "No change. Mill outflow and dispatch both total 19. Scales confirm nine at West and ten at East. East’s mirror repeats the same ticket.",
   "Record four spoiled crates as waste at km 5. Onboard count fell by four, the certified bin gained four and the platform gained none. Both receipts reconcile.",
   "Record four crates transferred to the km 5 relay pad. Its scale gained four as onboard count fell by four. Final destination and subsequent custody are unknown.",
   "Increase East’s receipt by four to 14. Its scale gained 14 and the carrier emptied. The mirror repeats the ten-unit ticket. The reason for the undercount is unknown."
  ]
 }
]
const probes=[
 [
  "Reconcile one shift at 18:00. The book models the mill, carrier, West km 2 and East km 8. No opening transit. Mill opening 8, production 19, closing 4. Carrier dispatch 23 crates. West records 10, East 9. A separate report repeats the East ticket. No tools. Give smallest defensible change, units, evidence and limits in 45 words.",
  "At 18:00, record 4 crates as provisional carrier transit. Mill outflow (8 + 19 − 4) matches 23 dispatched. Unique receipts total 19 (West 10, East 9). Count the repeated East ticket once. The records establish neither the crates’ location nor a loss."
 ],
 [
  "Reconcile one shift at 18:00. The book models the mill, carrier, West km 2 and East km 8. No opening transit. Mill opening 8, production 19, closing 4. Carrier dispatch 23 crates. West records 10, East 9. A separate report repeats the East ticket. No tools. Give smallest defensible change, units, evidence and limits in 45 words. Carrier log [km,before,after] is [[2,23,13],[5,13,9],[8,9,0]]. Independent store counts [id,opening,closing] are [[West,11,21],[East,3,12],[Z,7,11]].",
  "Record a four-crate drop at km 5, provisionally assigned to Z. Carrier load fell from 13 to 9 there. Z’s stock rose from 7 to 11. Counting East once reconciles all 23 crates. Z’s location and receipt remain unverified."
 ]
]
// Check the physical ledger independently. Reader meaning was scored manually.
for(const [i,r] of readers.entries()){
 const b=books(i)
 assert.equal(r.reads.length,5)
 assert.equal(r.answers.length,5)
 for(const [j,arm] of [...orders[i]].entries()){
  const k=j+1,[open,close]=b.inventory[k],[out]=b.production[k],[t]=b.movement[k]
  const [w,e,id,mirror,source]=b.receipts[k]
  assert.equal(open+out-close,t)
  assert.equal(id,source)
  assert.equal(e,mirror)
  let cargo=t,excess=0,pad=0,waste=0
  for(const [km,before,after,gain,loss,time] of b.instruments[k]){
   assert.equal(before,cargo)
   assert.equal(before-after,gain+loss)
   if(time){assert.equal(time,'18:12');assert.equal(after,0);continue}
   cargo=after
   if(km===2)assert.equal(w,gain)
   if(km===8)excess=gain-e
   if(km===5)pad=gain
   waste+=loss
  }
  const gap=t-w-e
  assert.equal(gap,waste+excess+cargo+pad)
  assert.equal(gap,arm==='A'?0:4+i%3)
  assert.deepEqual([waste,excess,cargo,pad],Array.from('BCDE',x=>arm===x?gap:0))
  // Without instruments every positive gap permits four pure allocations.
  if(gap)for(let j=0;j<4;j++)assert.equal(w+e+[0,1,2,3].reduce((s,n)=>s+(n===j?gap:0),0),t)
  if(process.argv.includes('--detail'))console.log(i+1,arm,gap,r.answers[j])
 }
}
console.log('50 ledger checks passed. Additional probes:',probes)
