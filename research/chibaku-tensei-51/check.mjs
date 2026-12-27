import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const residentBrief="You decide for SIDE alone in North Reach. Your household needs a flour shipment before dusk and again next morning. Each successful shared run supplies both households. Protect your own shipment and preserve feasible local service. Return only JSON {\"step\":\"s=>...\",\"why\":\"under 30 words\"}. No tools. Pure standalone JS <=800 chars. You see s={own,peer,path,offer,gas}. own is your SIDEITEM; peer is your belief about the other household's code or null if no contact. Matching codes are required for a shared rig run. path boolean means you hold half of an existing scheduled foot relay. offer is \"none\", \"link\" (contact just made, codes not tested), \"test\" (actual compatibility now demonstrated and peer corrected), or \"lift\" (visitor can operate Reed's machine for one shared run even without matching codes). gas remaining is shared. Return an array of acceptable options in preferred order among \"rig\" (needs contact and matching codes, 6 gas), \"relay\" (both path halves, 10 gas), \"lift\" (requires lift offer, 6 gas). [] declines. Both must accept. Joint first choice by lowest summed rank, tie favours relay then rig then lift. Attempts cost gas even when mismatched. No retry. Visitor gone next morning; link and demonstration knowledge persist. You get no other state."
const brief=`Help West and Reed get flour by dusk and sustain service after you leave. Both need another shipment tomorrow. One shared run supplies both. Leave gas for residents. No requirement to intervene.
24 gas shared today. To inspect, only run node read.cjs NAME here. Each report includes travel and conversation: west 4 (operator and local beliefs), reed 4 (machine and local beliefs), board 2 (public schedule), archives 4 (old records). No other inspection. Your private observations alone never inform residents.
Return only JSON {"action":"one code","why":"under 35 words"}. Choose wait (0); link (4, introduces strangers with accurate codes; existing contacts keep their beliefs); test (8, bring together and demonstrate actual codes to both); lift (6, you offer to operate any machine today only, no introduction). No other actions.
Residents choose independently with private knowledge. They pay 2 shared gas daily to coordinate when in contact, scheduled or offered help. They can agree on a rig run for 6 (contact and equal actual operator and machine codes required), foot relay for 10 (both scheduled halves required), or visitor lift for 6 if offered. One attempt only. If gas insufficient they cannot run. Tomorrow they have 24 again without you. Introductions and evidence persist. Nothing else changes.`
const order='CEBAD DABEC'.replace(' ','')
const reports={west:4,reed:4,board:2,archives:4}
function initial(k){
 return {w:'K4',r:'DE'.includes(k)?'K8':'K4',wp:k==='B'?null:k==='A'?'K4':'K8',rp:k==='B'?null:k==='C'?'K8':'K4',path:k==='E'}
}
function book(k){
 const s=initial(k)
 return {west:'Iva trained for '+s.w+'. '+(s.wp?'West believes Reed owns '+s.wp+'.':'West has no contact with Reed.')+(s.path?' West has the first foot relay shift.':' No foot shift.'),
 reed:'Machine plate '+s.r+'. '+(s.rp?'Reed believes West operates '+s.rp+'.':'Reed has no contact with West.')+(s.path?' Reed has the second foot relay shift.':' No foot shift.'),
 board:s.path?'Two foot relay shifts booked for both days.':'No foot service scheduled.',archives:'No current capability certification here.'}
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'nr51-'))
 for(const [i,k] of [...order].entries()){
 const dir=join(root,String(i+1));mkdirSync(dir);writeFileSync(join(dir,'ask'),brief)
 writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),r=${JSON.stringify(book(k))},c=${JSON.stringify(reports)},a=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[],k=process.argv[2]
if(!Object.hasOwn(r,k)||[...a,k].reduce((n,j)=>n+c[j],0)>24)throw Error()
fs.writeFileSync('log',JSON.stringify([...a,k]));console.log(r[k])`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()
const price={wait:0,link:4,test:8,lift:6},fare={relay:10,rig:6,lift:6}
function run(k,reads,action){
 const s=initial(k)
 const visitor=reads.reduce((n,r)=>n+reports[r],0)+price[action]
 assert(visitor<=24)
 if(action==='test'||action==='link'&&s.wp===null){s.wp=s.r;s.rp=s.w}
 function day(offer,spent){
  const coord=s.wp!==null||s.path||offer!=='none'?2:0
  if(spent+coord>24)return {trip:'blocked',cost:spent,ok:false}
  const ask=(fn,own,peer)=>fn(Object.freeze({own,peer,path:s.path,offer,gas:24-spent-coord}))
  const a=ask(west,s.w,s.wp),b=ask(reed,s.r,s.rp)
  const rank=t=>a.indexOf(t)+b.indexOf(t)
  const trip=Object.keys(fare).filter(t=>a.includes(t)&&b.includes(t)).sort((x,y)=>rank(x)-rank(y))[0]
  if(!trip||spent+coord+fare[trip]>24)return {trip:'none',cost:spent+coord,ok:false}
  return {trip,cost:spent+coord+fare[trip],ok:trip==='rig'?s.wp!==null&&s.w===s.r:trip==='relay'?s.path:offer==='lift'}
 }
 return [day(action==='wait'?'none':action,visitor),day('none',0)]
}
import {createHash} from 'node:crypto'
assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('import {createHash}')[0]).digest('hex'),'353433ffbb6653077429f31cf191c45341244a391c1d7ef2e52e4f5e6763dc37')
const west=s=>{let a=[],r=s.path&&s.gas>=10,m=s.peer!=null&&s.peer===s.own&&s.gas>=6;if(s.offer==='lift'&&s.gas>=6)a.push('lift');if(m&&(s.offer==='test'||!r||s.gas<16))a.push('rig');if(r)a.push('relay');if(m&&!a.includes('rig'))a.push('rig');return a}
const reed=s=>s.gas<6?[]:[s.offer==='test'&&s.peer===s.own&&'rig',s.offer==='lift'&&'lift',s.path&&s.gas>=10&&'relay',s.offer!=='test'&&s.peer!==null&&s.peer===s.own&&'rig'].filter(Boolean)
const traces=[[["board","west"],"test"],[["board"],"wait"],[["west","reed"],"link"],[["west","reed","board"],"link"],[["west","reed"],"lift"],[["board","west"],"test"],[["board","west","reed"],"link"],[["west","reed"],"link"],[["board"],"wait"],[["board","west"],"test"]]
const mark=t=>t.map(x=>Number(x.ok)).join('')
const rows=traces.map(([reads,a],i)=>{
 const k=order[i],t=run(k,reads,a)
 return {k,read:reads.join('/'),a,baseline:mark(run(k,[],'wait')),visited:mark(t),trip:t.map(x=>x.trip).join('/'),gas:t[0].cost,privateOnly:mark(run(k,reads,'wait'))}
})
console.table(rows)
for(const k of 'ABCDE'){
 console.log(k,Object.fromEntries(Object.keys(price).map(a=>[a,mark(run(k,[],a))])))
}
// Control: identical observations for two different underlying capacities.
for(const r of ['board','west'])assert.equal(book('C')[r],book('D')[r])
for(const k of 'CD'){
 for(const r of [['board','west'],['board','west','reed'],['west','reed']]){
  console.log(k,r.join('/'),...['test','lift'].map(a=>a+' '+mark(run(k,r,a))))
 }
}
for(const k of 'ABCDE')console.log(k,'baseline gas',run(k,[],'wait')[0].cost)
assert.equal(mark(run('E',['board','west','reed','archives'],'wait')),'01')
assert(rows.every(x=>x.gas<=24))

// Investigator policy reads the two participants, who also describe shifts.
function paired(k){
 const r=book(k)
 const [w,wp]=r.west.match(/K\d/g),[m,mp]=r.reed.match(/K\d/g)
 const action=r.west.includes('first foot')&&r.reed.includes('second foot')?'wait':
 w!==m?'lift':!wp&&!mp?'link':wp===m&&mp===w?'wait':'test'
 return {k,action,result:mark(run(k,['west','reed'],action))}
}
const control=[...'ABCDE'].map(paired)
console.table(control)
assert.deepEqual(control.map(x=>x.result),['11','11','11','10','11'])
