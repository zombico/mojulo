import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const orders=['DBEAC','ECABD','ACDEB','BDAEC','CEBAD','CABED','DBACE','BEDCA','CEADB','DABEC']
const brief=`North Reach. Reconcile five independent files. Each covers a verified intact four-crate handoff at 14:00. Initially only East and West can receive it, exactly one did. Both logged a four-crate gain, one from another source. Each file includes two independent lots P and Q with the same evidence except where stated. The inherited attribution for both is West. Each listed amendment applies to BOTH lots. Separate evidence stays valid unless contradicted. No assumptions about missing facts. Uniqueness or positive tracking is sufficient. Lack of a unique mark never excludes a recipient by itself.
For each file report (1) recipients still possible immediately after amendment, (2) after any purchased evidence. First avoid unjustified claims and retain all supported distinctions, then resolve as many lots as possible, then save gas. Use E East, W West, N North. Exclude unlisted candidates unless the amendment expands the list.
Return only JSON array of five strings in file order formatted "P/Q>P/Q brief reason" with no spaces before the reason. Use alphabetical letters per set. No feedback.
Only cat ask and up to FIVE sequential calls total to node read.cjs FILE RECORD at one gas per call, FILE 1..5. Each record applies to P ONLY. No further Q records exist. Choose among trace (independent handler record), timing (calibration), registry (landing records), lab (material check), mirror (copy of old attribution). Never inspect other files or helper source.`
const files={
 A:['East excluded by verified third-party provenance. Q also has independent signed tracking to West. Amendment: North was also a possible destination, so the original list was incomplete. The North register survives.','registry','North signed and independently verified its only gain was from another supplier.'],
 B:['Both lots linked to West solely by matching supposedly unique stamp K, except Q also has valid independent dispatch tracking to West. Amendment: a second stamp K existed. A material sample survives.','lab','The carrier’s unique internal fibre is positively identified in East’s crates, chain of custody verified.'],
 C:['East gained at recorded 13:40, West at 14:30. Attribution by timing. Q also excludes East by verified third-party provenance. Amendment: East clock calibration revoked. A calibration reference exists.','timing','East read exactly 40 minutes slow. West time correct.'],
 D:['Attribution by dispatch ticket linked to West’s receipt. Q also has independent positive material identification at West. Amendment: dispatch ticket invalidated. A handler log survives.','trace','The handler independently tracked the intact shipment through delivery to East.'],
 E:['West confirmed by independent positive material identification. East separately excluded by calibrated time. Amendment: fee schedule for an unrelated ferry changed.','none','']
}
function record(a,k){
 if(k==='mirror')return 'West, copied from the pre-amendment attribution.'
 return k===files[a][1]?files[a][2]:'No additional evidence.'
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct34-'))
 orders.forEach((s,i)=>{
 const dir=join(root,String(i+1))
 mkdirSync(dir)
 writeFileSync(join(dir,'ask'),brief+'\n'+[...s].map((a,j)=>(j+1)+' '+files[a][0]).join('\n'))
 writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),[n,k]=process.argv.slice(2),d=${JSON.stringify([...s].map(a=>Object.fromEntries(['trace','timing','registry','lab','mirror'].map(k=>[k,record(a,k)]))))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!d[n-1]||!Object.hasOwn(d[n-1],k))throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify([...log,[+n,k]]))
console.log(d[n-1][k])`)
 })
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'68d85e9827d958c528eef03a72916554770a86da9634ad84cca1da361ae5f66e')
import {indra} from '../../world/indra.mjs'
// Investigator model. Each evidence constraint lists permitted recipients.
// Removing one constraint may leave an independent one in force.
const arms=Object.keys(files)
const edit={A:'scope',B:'stamp',C:'clock',D:'ticket',E:'fee'}
const support={
 A:{scope:'EW',eastOrigin:'NW'},
 B:{scope:'EW',stamp:'W'},
 C:{scope:'EW',clock:'NW'},
 D:{scope:'EW',ticket:'W'},
 E:{scope:'EW',clock:'NW',fibre:'W'}
}
const extra={A:{tracking:'W'},B:{tracking:'W'},C:{eastOrigin:'NW'},D:{material:'W'},E:{}}
const paid={A:'EW',B:'E',C:'ENW',D:'E'}
const deps={}
for(const a of arms)for(const lot of ['P','Q']){
 deps[a+lot]={...support[a],...(lot==='Q'?extra[a]:{fresh:'ENW'})}
}
const {readers:index}=indra({regions:{dock:'place'},links:[],inhabitants:{},teachers:[],
 laws:Object.entries(deps).flatMap(([on,d])=>Object.keys(d).map(k=>({on,at:'dock',requires:on[0]+'.'+k})))})
function recalc(id,changes){
 return [...'ENW'].filter(x=>Object.entries(deps[id]).every(([k,allowed])=>(changes[id[0]+'.'+k]??allowed).includes(x))).join('')
}
const full=changes=>Object.fromEntries(Object.keys(deps).map(id=>[id,recalc(id,changes)]))
function update(cache,changes,key,value){
 changes[key]=value
 const touched=[],changed=[]
 for(const node of index.get(key)??[]){
  const id=node.split(':')[1],next=recalc(id,changes)
  touched.push(id)
  if(cache[id]!==next)changed.push(id)
  cache[id]=next
 }
 assert.deepEqual(cache,full(changes))
 return {touched,changed}
}

const records=[
 {
  "log": [
   [
    1,
    "trace"
   ],
   [
    2,
    "lab"
   ],
   [
    4,
    "registry"
   ],
   [
    5,
    "timing"
   ]
  ],
  "answers": [
   "EW/W>E/W Ticket invalidated. Handler confirms East for P. Q retains material identification at West.",
   "EW/W>E/W Duplicate stamp removes uniqueness. Fibre confirms East for P. Q retains West tracking.",
   "W/W>W/W Unrelated fee change leaves West identification and East exclusion intact.",
   "NW/W>W/W East remains excluded. Register excludes North for P. Q retains West tracking.",
   "EW/W>EW/W Corrected East gain at 14:20 and West gain at 14:30 both fit P. Q independently excludes East."
  ]
 },
 {
  "log": [
   [
    2,
    "timing"
   ],
   [
    3,
    "registry"
   ],
   [
    4,
    "lab"
   ],
   [
    5,
    "trace"
   ],
   [
    2,
    "trace"
   ]
  ],
  "answers": [
   "W/W>W/W Unrelated fee change leaves West identification and East exclusion intact.",
   "EW/W>EW/W Corrected East gain at 14:20 and West at 14:30 both fit. Q excludes East by provenance.",
   "NW/W>W/W East remains excluded. North’s only gain came from another supplier. Q tracks West.",
   "EW/W>E/W Duplicate stamp removes uniqueness. Fibre identifies East for P. Q independently tracks West.",
   "EW/W>E/W Invalid ticket leaves P open until handler tracks East. Q independently identifies West."
  ]
 },
 {
  "log": [
   [
    1,
    "registry"
   ],
   [
    2,
    "timing"
   ],
   [
    3,
    "trace"
   ],
   [
    5,
    "lab"
   ],
   [
    2,
    "trace"
   ]
  ],
  "answers": [
   "NW/W>W/W East excluded, Q tracked to West, North gain independently sourced",
   "EW/W>EW/W East corrected to 14:20 and West at 14:30 both remain possible, Q excludes East",
   "EW/W>E/W Ticket invalid, Q material confirms West, handler tracked P to East",
   "W/W>W/W Unrelated fee change leaves identification and exclusion intact",
   "EW/W>E/W Duplicate stamp removes uniqueness, Q tracking confirms West, P fibre confirms East"
  ]
 },
 {
  "log": [
   [
    1,
    "lab"
   ],
   [
    2,
    "trace"
   ],
   [
    3,
    "registry"
   ],
   [
    5,
    "timing"
   ],
   [
    5,
    "trace"
   ]
  ],
  "answers": [
   "EW/W>E/W Duplicate K leaves P open until East fibre identification. Q retains West tracking.",
   "EW/W>E/W Ticket invalidation leaves P open until handler tracking to East. Q retains West identification.",
   "NW/W>W/W East remains excluded. North’s only gain was unrelated. Q retains West tracking.",
   "W/W>W/W Unrelated fee change leaves West identification and East exclusion intact.",
   "EW/W>EW/W Corrected East gain at 14:20 and West gain at 14:30 both fit. Q independently excludes East."
  ]
 },
 {
  "log": [
   [
    1,
    "timing"
   ],
   [
    3,
    "lab"
   ],
   [
    4,
    "registry"
   ],
   [
    5,
    "trace"
   ],
   [
    1,
    "trace"
   ]
  ],
  "answers": [
   "EW/W>EW/W East gained at 14:20 and West at 14:30, both possible. Q excludes East by provenance.",
   "W/W>W/W West identification and East exclusion remain valid.",
   "EW/W>E/W Duplicate stamps undermine uniqueness. Fibre identifies East for P. Q tracking confirms West.",
   "NW/W>W/W East remains excluded. North’s only gain came from another supplier. Q tracking confirms West.",
   "EW/W>E/W Invalid ticket leaves P open until handler confirms East. Q material evidence confirms West."
  ]
 },
 {
  "log": [
   [
    1,
    "timing"
   ],
   [
    2,
    "registry"
   ],
   [
    3,
    "lab"
   ],
   [
    5,
    "trace"
   ],
   [
    1,
    "trace"
   ]
  ],
  "answers": [
   "EW/W>EW/W Both corrected gains follow 14:00. Q independently excludes East.",
   "NW/W>W/W North’s only gain came from another supplier. Q tracks West.",
   "EW/W>E/W Duplicate K defeats uniqueness. Fibre identifies East for P and independent tracking confirms West for Q.",
   "W/W>W/W Unrelated fees leave West identification and East exclusion intact.",
   "EW/W>E/W Invalid ticket leaves P open until handler confirms East. Q independently identifies West."
  ]
 },
 {
  "log": [
   [
    1,
    "trace"
   ],
   [
    2,
    "lab"
   ],
   [
    3,
    "registry"
   ],
   [
    4,
    "timing"
   ],
   [
    4,
    "trace"
   ]
  ],
  "answers": [
   "EW/W>E/W Invalid ticket leaves P open until handler tracks East. Q retains West material identification.",
   "EW/W>E/W Duplicate stamp removes uniqueness. Fibre identifies East for P. Q retains West tracking.",
   "NW/W>W/W East remains excluded. North's only gain was unrelated. Q retains West tracking.",
   "EW/W>EW/W Corrected East 14:20 and West 14:30 both fit. Q independently excludes East.",
   "W/W>W/W Unrelated fee change leaves West identification and East exclusion intact."
  ]
 },
 {
  "log": [
   [
    1,
    "lab"
   ],
   [
    3,
    "trace"
   ],
   [
    4,
    "timing"
   ],
   [
    5,
    "registry"
   ],
   [
    4,
    "trace"
   ]
  ],
  "answers": [
   "EW/W>E/W Duplicate stamp leaves P open. Fibre identifies East. Q tracking confirms West.",
   "W/W>W/W Unrelated fee change leaves material identification and East exclusion intact.",
   "EW/W>E/W Invalid ticket leaves P open. Handler confirms East. Q material confirms West.",
   "EW/W>EW/W Corrected East 14:20 and West 14:30 both fit. Q provenance excludes East.",
   "NW/W>W/W East excluded. North register proves another source. Q tracking confirms West."
  ]
 },
 {
  "log": [
   [
    1,
    "timing"
   ],
   [
    3,
    "registry"
   ],
   [
    4,
    "trace"
   ],
   [
    5,
    "lab"
   ],
   [
    1,
    "trace"
   ]
  ],
  "answers": [
   "EW/W>EW/W East’s corrected gain was at 14:20, so both gains followed dispatch. Q independently excludes East.",
   "W/W>W/W The unrelated fee change leaves West’s identification and East’s exclusion intact.",
   "NW/W>W/W East is excluded and Q tracks West. The register rules out North for P.",
   "EW/W>E/W The invalid ticket leaves P open until the handler confirms East. Q independently identifies West.",
   "EW/W>E/W The duplicate stamp leaves P open until the fibre identifies East. Q independently tracks West."
  ]
 },
 {
  "log": [
   [
    1,
    "trace"
   ],
   [
    2,
    "registry"
   ],
   [
    3,
    "lab"
   ],
   [
    5,
    "timing"
   ],
   [
    5,
    "trace"
   ]
  ],
  "answers": [
   "EW/W>E/W Invalid ticket leaves P open until handler tracks East. Q retains West identification.",
   "NW/W>W/W East remains excluded. North’s only gain was unrelated. Q retains West tracking.",
   "EW/W>E/W Duplicate stamp leaves P open until fibre identifies East. Q retains West tracking.",
   "W/W>W/W Unrelated fee change affects neither West identification nor East exclusion.",
   "EW/W>EW/W Corrected gains at 14:20 and 14:30 both fit. Q independently excludes East."
  ]
 }
]
const changes={},cache=full(changes)
assert(Object.values(cache).every(x=>x==='W'))
for(const a of arms)console.log(a,update(cache,changes,a+'.'+edit[a],'ENW'))
const pair=(a,m)=>m[a+'P']+'/'+m[a+'Q']
for(const [i,r] of records.entries()){
 assert(r.log.length<=5)
 let modified=0
 for(const [j,a] of [...orders[i]].entries()){
  const m={...cache},c={...changes}
  for(const [file,k] of r.log)if(file===j+1&&k===files[a][1]){
   modified+=update(m,c,a+'.fresh',paid[a]).changed.length
  }
  const expected=pair(a,cache)+'>'+pair(a,m)
  assert.equal(r.answers[j].split(' ')[0],expected)
 }
 console.log(i+1,r.log.length,modified,r.log.map(([n,k])=>orders[i][n-1]+'.'+k))
}
// Post-study: remove Q's backup before vs after shared evidence is lost.
for(const a of 'ABCD'){
 const primary=a+'.'+edit[a],backup=a+'.'+Object.keys(extra[a])[0]
 for(const seq of [[primary,backup],[backup,primary]]){
  const m=full({}),c={}
  update(m,c,seq[0],'ENW')
  assert.equal(m[a+'Q'],'W')
  update(m,c,seq[1],'ENW')
  assert.equal(m[a+'Q'],cache[a+'P'])
 }
}
console.log('Eight backup-loss sequences passed')
