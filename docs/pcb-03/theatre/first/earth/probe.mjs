import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {createWorld} from './source/control/lib/world/contracts.js'
import {createClocks} from './source/control/lib/world/clocks.js'
import {createContactRouter} from './source/control/lib/world/contact.js'
import {memoryRule,openSessionMemory} from './source/control/lib/world/session-memory.js'
import {applyEntrance} from './source/control/lib/motion/interpolate.js'

const A={stage:{span:280},bird:{open:4,message:'Home'}}
const validate=({bird})=>({ok:bird.open===4 && bird.message==='Home',rule:'only at arrival'})
const build=(resources,epoch)=>createWorld({world:'play',epoch,resources,validate})
const o=build(A,'tour')
const edit=(resource,field,value)=>o.fork([{resource,field,value}])
const base=o.fork(), b=edit('stage','span',420), early=edit('bird','open',2)
const cue=o.read(base,'bird',['open'])
assert(o.matches(b,cue))
assert(!o.matches(b,o.read(base,'stage',['span'])))
assert.throws(()=>o.compose([{view:b},{view:edit('stage','span',350)}]),{code:'CONFLICT'})
const mixed=o.compose([{view:b},{view:early}])
assert(!o.publish(mixed).ok)
assert.deepEqual(o.snapshot().resources,A)
function sample(r,t){
 const {span}=r.stage
 return {x:span*t/4, text:applyEntrance({kind:'text',value:r.bird.message},'type-on','left',Number(t>=r.bird.open)).value}
}
function run(owner){return createClocks({owner,spacing:0,initial:sample(owner.snapshot().resources,0),step:(_,tick,r)=>sample(r,tick+1)})}
const c=run(o)
c.open()
const h=c.branch(b)
const future=[c.read().state,...Array.from({length:4},()=>c.forecast(h,1).state)]
assert.equal(c.status().world,0)
assert.equal(c.status().speculative,4)
const {receipt}=c.commit(h)
assert(receipt.ok && c.status().world===0)
assert.throws(()=>o.preview(base),{code:'STALE'})
const live=[c.read().state,...Array.from({length:4},()=>{c.advance(1);return c.read().state})]
assert.deepEqual(live,future)
assert.deepEqual(live.map(f=>f.text),['','','','','Home'])
const fly=span=>applyEntrance({x:span},'fly-in','left',0)
assert.equal(fly(A.stage.span).x,0)
assert.equal(fly(o.snapshot().resources.stage.span).x,140)
console.log({live,presetStart:[fly(A.stage.span),fly(o.snapshot().resources.stage.span)]})
const dir=mkdtempSync('./probe-')
try{
 const save=dir+'/scene.json'
 writeFileSync(save,JSON.stringify({A,accepted:o.snapshot(),receipt}))
 const saved=JSON.parse(readFileSync(save))
 const successor=build(saved.accepted.resources,'next')
 assert.equal(successor.snapshot().revision,0)
 const next=run(successor)
 for(const [i, expected] of live.entries()){if(i) next.advance(1);assert.deepEqual(next.read().state,expected)}
 const key={project:'play',scope:'B',revision:'tour-1',concept:'readable',code:'test-1'}
 const event=(source,answer)=>({key,source,kind:'verified',answer,detail:'synthetic fixture'})
 let db=new DatabaseSync(dir+'/memory')
 openSessionMemory(db).record([event('crew1',true)])
 db.close()
 db=new DatabaseSync(dir+'/memory')
 const m=openSessionMemory(db)
 const route=()=>createContactRouter({clock:c,routes:[{name:'check',fields:['span'],local:memoryRule(m,()=>key)}]})
 const r=route(), facts={span:420}
 const first=r.poll(facts)
 assert.equal(first.sources.check,'local')
 m.record([event('crew2',false)])
 assert.equal(m.recall(key).status,'conflict')
 const warm=r.poll(facts)
 assert.equal(warm.sources.check,'reuse')
 assert.equal(warm.answers.check,true)
 const cold=route().poll(facts,()=>['unresolved'])
 assert.equal(cold.sources.check,'review')
 console.log({revision:saved.accepted.revision,restored:successor.snapshot().revision,memory:m.recall(key),warm:warm.answers,cold:cold.answers})
 db.close()
}finally{rmSync(dir,{recursive:true})}
