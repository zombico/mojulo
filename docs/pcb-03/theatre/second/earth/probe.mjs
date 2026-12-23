import {createWorld} from '../source/control/lib/world/contracts.js'
import {createClocks} from '../source/control/lib/world/clocks.js'
import {createContactRouter} from '../source/control/lib/world/contact.js'
import {memoryRule,openSessionMemory} from '../source/control/lib/world/session-memory.js'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
const survey={A:{width:280,id:1},B:{width:280,id:1}}
const init={A:{width:280,id:1,catch:4},B:{width:280,id:1,catch:4},paper:{message:'Home'}}
const validate=r=>({ok:['A','B'].every(k=>r[k].width<=80*r[k].catch)&&r.paper.message==='Home'})
const owner=createWorld({world:'play',epoch:'tour',resources:init,validate})
const clock=k=>createClocks({owner,initial:null,spacing:0,step:(_,t,r)=>{
 const stop=r[k].catch
 return [Math.min(t+1,stop)*r[k].width/stop,t+1>=stop?r.paper.message:'']
}})
const run=k=>{
 const r=owner.snapshot().resources[k]
 if(survey[k].id!==r.id || survey[k].width!==r.width)return 'hold'
 const c=clock(k)
 return Array.from({length:r.catch+1},()=>{c.advance(1);return c.read().state})
}
const A=run('A')
const edit=fields=>owner.fork(Object.entries(fields).map(([field,value])=>({resource:'B',field,value})))
survey.B={width:420,id:2}
const width=edit(survey.B)
assert(!owner.publish(width).ok)
assert.equal(run('B'),'hold')
assert.deepEqual(run('A'),A)
const raw=clock('B')
raw.advance(4)
assert.deepEqual(raw.read().state,[280,'Home'])
const fix=owner.compose([{view:width},{view:edit({catch:6})}])
assert(owner.publish(fix).ok)
assert.deepEqual(run('A'),A)
const B=run('B')
assert.deepEqual(B,[[70,''],[140,''],[210,''],[280,''],[350,''],[420,'Home'],[420,'Home']])
console.log({unprotected:raw.read().state,A,B})
const key={project:'tour',concept:'readable',scope:'B',revision:'tour-1',code:'check-1'}
const db=new DatabaseSync(':memory:')
const memory=openSessionMemory(db)
let version=0
function report(source,answer){version+=memory.record([{key,source,answer,kind:'verified',detail:'synthetic'}])}
const router=createContactRouter({clock:clock('B'),routes:[{name:'check',fields:['width','version'],local:memoryRule(memory,()=>key)}]})
const poll=()=>router.poll({width:420,version},()=>['unresolved'])
report('one',true)
assert.equal(poll().sources.check,'local')
report('one',true)
assert.equal(poll().sources.check,'reuse')
report('two',false)
const conflict=poll()
assert.equal(conflict.sources.check,'review')
assert.equal(conflict.answers.check,'unresolved')
console.log({version,source:conflict.sources,answer:conflict.answers})
db.close()
