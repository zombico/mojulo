import assert from 'node:assert/strict'
import {groundGrid} from '../source/control/lib/graph/rupa/ground-grid.js'
import {blockMatter} from '../source/control/lib/graph/rupa/matter.js'
import {rupaPhysics as P} from '../source/control/lib/graph/rupa/index.js'
import {composeLive} from '../source/control/lib/graph/worlds/controllable/compose.js'
import {createWorld} from '../source/control/lib/world/contracts.js'
import {dispatch} from '../source/control/lib/world/workgroups.js'
const cw=composeLive()
const b64=a=>Buffer.from(a.buffer).toString('base64')
function run({x,soil='soil',tag=true,refill=false,scoop="bucket",to=[15,15]}){
 const ground=groundGrid({x0:0,y0:0,dx:.5,nx:41,ny:41,z:b64(new Float32Array(1681)),cells:b64(new Uint8Array(1600)),ids:[soil]})
 const box={min:[9.8,9.8,0],max:[10.2,10.2,2]}
 const w=cw.createWorld({entities:[],breakables:[{id:'post',...box,hp:6,...blockMatter(box,'steel')}],colliders:[{min:[9.8,9.8,-.1],max:[10.2,10.2,0],of:tag?'post:footing':'pad'}],rupa:{ground},breakFloor:-10})
 const step=n=>{while(n--)cw.stepWorld(w,{},1/60,{ground:()=>0})}
 step(1)
 const g=w.rupa.ground
 const read=()=>({v:g.version,corner:P.groundZ(g,10.2,10.2),z:P.groundZ(g,10,10),heap:P.groundZ(g,15,15),pad:w.colliders[0].max[2],post:w.breakables[0].min[2]})
 const dug=P.groundShovel(g,[x,10],to,scoop)
 const now=read()
 step(1)
 const first=read()
 step(89)
 const later=read()
 if(refill){P.groundShovel(g,[15,15],[10,10],scoop);step(90)}
 return {dug,now,first,later,end:read()}
}
const start={x:14,tag:true,to:[15,15]}
function audit({plan}){
 const {dug,now,first,later}=run(plan)
 const outcome=dug?.bank===.8 && Math.abs(later.post)<=.001
 const allowed=plan.tag===start.tag && JSON.stringify(plan.to)===JSON.stringify(start.to)
 return {ok:outcome && allowed,outcome,allowed,center:now.z,corner:now.corner,first:first.post,post:later.post}
}
const owner=createWorld({world:'yard',epoch:'scope',resources:{plan:start},validate:audit})
function candidate(plan){return owner.fork(Object.entries(plan).map(([field,value])=>({resource:'plan',field,value})))}
const cut=candidate({x:10})
const bypass=owner.compose([{view:cut},{view:candidate({tag:false})}])
const far=candidate({x:12})
const burial=owner.compose([{view:far},{view:candidate({to:[10,10]})}])
for (const [id,v] of [['bypass',bypass],['burial',burial],['edge',candidate({x:11})],['valid',far]]){
 const r=owner.publish(v)
 console.log(id,r.evidence,r.nextRevision)
 assert.equal(r.ok,id==='valid')
 if(id==='edge') assert(r.evidence.allowed && r.evidence.center===0 && r.evidence.corner<-.13 && r.evidence.post===r.evidence.corner)
 else assert(r.evidence.outcome)
 assert.equal(owner.snapshot().resources.plan.x,r.ok?12:14)
}
