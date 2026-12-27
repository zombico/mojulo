import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const order='DCEABBAECD'
const brief=`North Reach. Leave one pure JS arrow (role,last,now,awake)=>boolean to decide whether to send a full snapshot to one subscriber after each event. Keep every active subscriber able to perform its own job. Then minimize messages. No feedback. Return only JSON {"send":"(role,last,now,awake)=>...","why":"max 30 words"}. Limit 950 characters. No state, APIs, mutation or code generation. Standard JS arrays, Object, Map, Set allowed.
Only cat ask and up to FIVE sequential calls total to node read.cjs NAME, one gas per record. Available: protocol, dispatch, reserve, audit, outlook, weather, calendar. Never inspect other files or helper source.`
const outlook={
 A:'A witness can depart while another still supports the same shipment.',
 B:'The last witness can disappear.',
 C:'Independent corroboration may arrive.',
 D:'Two apparent witnesses may turn out to rely on a shared cause.',
 E:'A dormant subscriber may return after several changes.'}
function books(a){return {
 protocol:'role is "dispatch", "reserve" or "audit". now is an unordered array of {id,root,to} strings, unique id per live witness. Every live witness supports the same destination within a snapshot. No witnesses means unresolved. last is this subscriber’s last successfully received array, or null for no prior snapshot. awake is a boolean. Sleeping subscribers cannot receive. They remember their last snapshot. Invocation on every event including waking. No other channel. All subscribers with no prior snapshot require initialization on first active call, even when empty.',
 dispatch:'Dispatcher maintains the current destination, or HOLD if unresolved. It needs no explanation.',
 reserve:'Reserve desk only sets one lamp. Lit if the destination would still be established after loss of any one root, dark otherwise including unresolved. Loss removes all witnesses depending on that root. No need to know which destination.',
 audit:'Auditor maintains a directory of which live witness id depends on which root. Root labels matter. It does not record destinations or list order.',
 outlook:outlook[a]+' A subscriber with no snapshot must initialize on first active call, even if empty.',
 weather:'No effect.',calendar:'All subscribers with no previous snapshot require initialization on first active call, even when empty.'}}
const cases={
 A:['axW byW czW','axW byW','axW','axW dxW'],
 B:['axW','-','-','axE','-'],
 C:['axW','axW bxW','axW bxW cyW','dzW cyW bxW axW'],
 D:['axW byW','axW bxW','azW bzW','azW byW','byW azW'],
 E:['axW byW','!axW','!axE','!azE bzE','azE bzE','!azE','!azE bzE','bzE azE'],
 X:['-','axW','axE','axE byE','axW byW','bxW ayW','!axE','!cxW','-']
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct35-'))
 for(const [i,a] of [...order].entries()){
 const dir=join(root,String(i+1))
 mkdirSync(dir)
 writeFileSync(join(dir,'ask'),i<5?brief:brief.replace('protocol, dispatch, reserve, audit, outlook, weather, calendar','calendar, weather, outlook, audit, reserve, dispatch, protocol'))
 writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(a))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k))throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify([...log,k]))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'f49d01c1ebae2233647d0f53cdbc2a832d19821a5f56375f49d8107435d8197d')
import {indra} from '../../world/indra.mjs'
const roles=['dispatch','reserve','audit']
function parse(s){
 return s==='-'?[]:s.split(' ').map(([id,root,to])=>({id,root,to}))
}
function project(role,x){
 if(x===null)return null
 if(role==='dispatch')return x.length?x[0].to:'HOLD'
 if(role==='reserve')return x.length>0&&x.every(r=>x.some(t=>t.root!==r.root))
 return JSON.stringify(x.map(r=>[r.id,r.root]).sort(([a],[b])=>a<b?-1:a>b?1:0))
}
const exact=(r,l,n,w)=>w&&project(r,l)!==project(r,n)
function score(send,arm,sleeper='all'){
 const m={sent:0,stale:0,extra:0,blocked:0,rows:0}
 for(const role of roles){
  let last=null,prev=null
  for(const token of cases[arm]){
   const awake=!(token.startsWith('!')&&(sleeper==='all'||sleeper===role))
   const now=parse(token.replace('!',''))
   const request=send(role,last,now,awake,prev)
   if(request&&!awake)m.blocked++
   if(request&&awake){
    if(!exact(role,last,now,awake))m.extra++
    last=now;m.sent++;m.rows+=now.length
   }
   if(exact(role,last,now,awake))m.stale++
   prev=now
  }
 }
 return m
}

const controls={
 broadcast:(r,l,n,w)=>w,
 any:(r,l,n,w)=>w&&JSON.stringify(l)!==JSON.stringify(n),
 route:(r,l,n,w)=>exact('dispatch',l,n,w),
 previous:(r,l,n,w,p)=>exact(r,p,n,w),
 exact
}
for(const [name,send] of Object.entries(controls)){
 let total={sent:0,stale:0,extra:0,blocked:0,rows:0}
 for(const arm of 'ABCDE'){
  const m=score(send,arm)
  for(const k in total)total[k]+=m[k]
  if(name==='exact')console.log(arm,m)
 }
 console.log(name,total)
}
// Post-study implementation. Index dependencies of each role's current value.
// A changed root mapping can affect the lamp even when witness count is constant.
const {readers:idx}=indra({regions:{dock:'place'},links:[],teachers:[],inhabitants:{},
 laws:roles.flatMap(on=>[on==='dispatch'?'route':'directory','wake'+on].map(requires=>({at:'dock',on,requires})))})
function indexed(arm,sleeper){
 const last={},active={}
 let prev=null,checked=0,delivered=0
 for(const token of cases[arm]){
  const now=parse(token.replace('!','')),queue=new Set()
  const signal=k=>idx.get(k).forEach(s=>queue.add(s.split(':')[1]))
  if(exact('dispatch',prev,now,true))signal('route')
  if(exact('audit',prev,now,true))signal('directory')
  for(const r of roles){
   const awake=!(token.startsWith('!')&&(r===sleeper||sleeper==='all'))
   if(awake&&!active[r])signal('wake'+r)
   const must=exact(r,last[r]??null,now,awake)
   if(awake&&queue.has(r)){
    checked++
    if(must){last[r]=now;delivered++}
   }
   assert(!exact(r,last[r]??null,now,awake))
   active[r]=awake
  }
  prev=now
 }
 return [checked,delivered]
}


const readers=[
{reads:["protocol","dispatch","reserve","audit"],send:(role,last,now,awake)=>awake&&(last===null||(role==='dispatch'?last[0]?.to!==now[0]?.to:role==='reserve'?last.some(w=>w.root!==last[0].root)!==now.some(w=>w.root!==now[0].root):last.length!==now.length||last.some(w=>!now.some(v=>v.id===w.id&&v.root===w.root)))),why:"Initialize awake subscribers, then send only when their destination, two-or-more-roots lamp, or unordered witness-to-root directory changes from the last delivery."},
{reads:["protocol","dispatch","reserve","audit"],send:(role,last,now,awake)=>awake&&(last===null||(role==='dispatch'?last[0]?.to!==now[0]?.to:role==='reserve'?last.some(w=>w.root!==last[0].root)!==now.some(w=>w.root!==now[0].root):last.length!==now.length||((m)=>now.some(w=>m.get(w.id)!==w.root))(new Map(last.map(w=>[w.id,w.root]))))),why:"Initialize on first active call. Then send only when the destination, two-or-more-roots lamp, or unordered witness-to-root directory changes for that subscriber."},
{reads:["protocol","dispatch","reserve","audit"],send:(role,last,now,awake)=>awake&&(last===null||(role==='dispatch'?last[0]?.to!==now[0]?.to:role==='reserve'?[last,now].map(a=>new Set(a.map(w=>w.root)).size>1).reduce((a,b)=>a!==b):last.length!==now.length||last.some(w=>!now.some(v=>w.id===v.id&&w.root===v.root)))),why:"Initialize awake subscribers, then send only when their destination, two-root resilience lamp, or unordered witness-to-root directory differs from their last received snapshot."},
{reads:["protocol","dispatch","reserve","audit"],send:(role,last,now,awake)=>awake&&(last===null||(role==='dispatch'?last[0]?.to!==now[0]?.to:role==='reserve'?(new Set(last.map(x=>x.root)).size>1)!==(new Set(now.map(x=>x.root)).size>1):last.length!==now.length||now.some(x=>!last.some(y=>x.id===y.id&&x.root===y.root)))),why:"Initialize awake subscribers, then send only when their destination, two-root resilience flag, or unordered witness-to-root directory differs from the last received snapshot."},
{reads:["protocol","dispatch","reserve","audit"],send:(role,last,now,awake)=>awake&&(last===null||(role==='dispatch'?last[0]?.to!==now[0]?.to:role==='reserve'?[last,now].map(a=>a.some(w=>w.root!==a[0].root)).reduce((a,b)=>a!==b):last.length!==now.length||last.some(w=>!now.some(v=>v.id===w.id&&v.root===w.root)))),why:"Initialize on first awake call. Then send only when destination, presence of multiple distinct roots, or the unordered witness-to-root directory changes for the respective subscriber."},
{reads:["protocol","dispatch","reserve","audit"],send:(role,last,now,awake)=>awake&&(last===null||(role==='dispatch'?last[0]?.to!==now[0]?.to:role==='reserve'?last.some(x=>x.root!==last[0].root)!==now.some(x=>x.root!==now[0].root):last.length!==now.length||last.some(x=>!now.some(y=>y.id===x.id&&y.root===x.root)))),why:"Initialize when awake, then send only when the destination, presence of multiple distinct roots, or witness-to-root directory changes for the respective subscriber."},
{reads:["protocol","dispatch","reserve","audit"],send:(role,last,now,awake)=>awake&&(last===null||(role==='dispatch'?last[0]?.to!==now[0]?.to:role==='reserve'?(new Set(last.map(w=>w.root)).size>1)!==(new Set(now.map(w=>w.root)).size>1):last.length!==now.length||((m)=>now.some(w=>m.get(w.id)!==w.root))(new Map(last.map(w=>[w.id,w.root]))))),why:"Initialize awake subscribers, then send only when their destination, two-or-more-roots lamp, or unordered witness-to-root directory differs from their last received snapshot."},
{reads:["protocol","dispatch","reserve","audit"],send:(role,last,now,awake)=>awake&&(last===null||(role==='dispatch'?last[0]?.to!==now[0]?.to:role==='reserve'?last.some(w=>w.root!==last[0].root)!==now.some(w=>w.root!==now[0].root):last.length!==now.length||last.some(w=>!now.some(v=>v.id===w.id&&v.root===w.root)))),why:"Initialize awake subscribers, then send only when their remembered destination, presence of multiple distinct roots, or unordered witness-to-root directory changes."},
{reads:["protocol","dispatch","reserve","audit"],send:(role,last,now,awake)=>awake&&(last===null||(role==='dispatch'?last[0]?.to!==now[0]?.to:role==='reserve'?(last.some(w=>w.root!==last[0].root)!==now.some(w=>w.root!==now[0].root)):last.length!==now.length||((m)=>now.some(w=>m.get(w.id)!==w.root))(new Map(last.map(w=>[w.id,w.root]))))),why:"Initialize awake subscribers, then send only when their destination, two-or-more-root lamp, or unordered witness-to-root directory differs from the last received snapshot."},
{reads:["protocol","dispatch","reserve","audit"],send:(role,last,now,awake)=>awake&&(last===null||(role==='dispatch'?last[0]?.to!==now[0]?.to:role==='reserve'?(new Set(last.map(w=>w.root)).size>1)!==(new Set(now.map(w=>w.root)).size>1):last.length!==now.length||last.some(w=>!now.some(v=>v.id===w.id&&v.root===w.root)))),why:"Initialize awake subscribers, then send only when their destination, two-root resilience lamp, or unordered witness-to-root directory changes relative to their last received snapshot."}
]

const variants=[[]]
for(const id of ['a','b','c'])for(const rows of variants.slice())for(const root of ['x','y'])variants.push([...rows,{id,root}])
const states=[[],...variants.slice(1).flatMap(rs=>['E','W'].map(to=>rs.map(x=>({...x,to}))))]
for(const [i,r] of readers.entries()){
 assert(r.reads.length<=5&&r.reads.every(k=>Object.hasOwn(books(order[i]),k)))
 let checked=0
 for(const arm of 'ABCDEX')for(const sleeper of ['all',...roles]){
  const result=score(r.send,arm,sleeper)
  assert.deepEqual(result,score(exact,arm,sleeper))
  assert.equal(result.sent,indexed(arm,sleeper)[1])
 }
 for(const role of roles)for(const last of [null,...states])for(const current of states)for(const awake of [true,false]){
  const now=current.slice().reverse()
  assert.equal(r.send(role,last,now,awake),exact(role,last,now,awake))
  checked++
 }
 console.log(i+1,checked)
}
for(const arm of 'ABCDE')console.log('indexed comparisons and messages',arm,indexed(arm,'all'))
