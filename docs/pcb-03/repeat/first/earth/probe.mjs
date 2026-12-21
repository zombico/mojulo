import assert from 'node:assert/strict'
import {groundGrid} from './source/control/lib/graph/rupa/ground-grid.js'
import {blockMatter} from './source/control/lib/graph/rupa/matter.js'
import {rupaPhysics as P} from './source/control/lib/graph/rupa/index.js'
import {composeLive} from './source/control/lib/graph/worlds/controllable/compose.js'
import {createWorld} from './source/control/lib/world/contracts.js'
import {dispatch} from './source/control/lib/world/workgroups.js'
const cw=composeLive()
const b64=a=>Buffer.from(a.buffer).toString('base64')
function run({x,soil='soil',tag=true,refill=false,scoop='bucket'}){
 const ground=groundGrid({x0:0,y0:0,dx:.5,nx:41,ny:41,z:b64(new Float32Array(1681)),cells:b64(new Uint8Array(1600)),ids:[soil]})
 const box={min:[9.8,9.8,0],max:[10.2,10.2,2]}
 const w=cw.createWorld({entities:[],breakables:[{id:'post',...box,hp:6,...blockMatter(box,'steel')}],colliders:[{min:[9.8,9.8,-.1],max:[10.2,10.2,0],of:tag?'post:footing':'pad'}],rupa:{ground},breakFloor:-10})
 const step=n=>{while(n--)cw.stepWorld(w,{},1/60,{ground:()=>0})}
 step(1)
 const g=w.rupa.ground
 const read=()=>({v:g.version,z:P.groundZ(g,10,10),heap:P.groundZ(g,15,15),pad:w.colliders[0].max[2],post:w.breakables[0].min[2]})
 const dug=P.groundShovel(g,[x,10],[15,15],scoop)
 const now=read()
 step(1)
 const first=read()
 step(89)
 const later=read()
 if(refill){P.groundShovel(g,[15,15],[10,10],scoop);step(90)}
 return {dug,now,first,later,end:read()}
}
for(const p of [{x:10,refill:true},{x:10,tag:false},{x:10,soil:'bedrock'},{x:12},{x:10,scoop:'hand'}]) console.log(p,JSON.stringify(run(p)))
const a=run({x:10,refill:true})
assert.deepEqual(a,run({x:10,refill:true}))
assert.deepEqual(a.dug,{bank:.8,loose:1})
assert(a.now.z<-.7 && a.now.pad===0 && a.first.pad===a.now.z && a.first.post>a.first.pad && a.later.post===a.later.pad)
assert(a.end.z>a.later.z && a.end.pad===a.later.pad)
assert.equal(run({x:10,tag:false}).later.post,0)
assert.equal(run({x:10,soil:'bedrock'}).dug,null)
const base={world:'yard',epoch:'demo',revision:0}
function check({plan}){
 const {dug,later:{post}}=run(plan)
 return {ok:dug?.bank===.8 && Math.abs(post)<=.001,post}
}
const owner=createWorld({...base,resources:{plan:{x:14}},validate:check})
const edit=value=>[{resource:'plan',field:'x',value}]
const binding={revision:'demo',units:'m'}
function search(finalists){
 const cmd={version:1,op:'place',reduce:'min',base,binding,writes:[['plan','x']],budget:{lanes:2,width:1,finalists}}
 const out=dispatch(owner,cmd,{op:'place',binding,prepare:()=>({count:2,expand:i=>edit(10+i*2),evaluate:r=>Math.abs(r.plan.x-10),verify:r=>check(r).ok})})
 console.log(out.receipt.attempts)
 return out.view
}
assert.equal(search(1),undefined)
const v=search(2)
const rejected=owner.publish(owner.fork(edit(10)))
assert(!rejected.ok && owner.snapshot().resources.plan.x===14)
const accepted=owner.publish(v)
assert(accepted.ok && owner.snapshot().resources.plan.x===12)
assert.throws(()=>owner.publish(v),{code:'STALE'})
console.log({rejected,accepted})
