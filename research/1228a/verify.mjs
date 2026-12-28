import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {fixture} from './fixture.mjs'
const beats=[[0,'Patrol'],[57,'Noticed'],[84,'Approaching'],[156,'Aligning'],[171,'Tending'],
 [222,'Relit'],[222,'Checking'],[258,'Verified'],[258,'Returning'],[398,'Rejoined'],[398,'Patrol']]
function agree(a,b,what){
 const n=Math.max(a.length,b.length)
 for(let i=0;i<n;i++)if(!same(a[i],b[i]))throw Error(what+' first difference at event '+i+
  ' expected '+JSON.stringify(b[i])+' observed '+JSON.stringify(a[i]))
}
for(const village of ['Slate','Cedar']){
 const {game:g,street,actor,world,scene,T}=fixture(village)
 const {game:heir}=fixture(village),second=fixture(village).game
 const at=n=>{g.start();g.advance(n)}
 const inspect=()=>g.read().events
 const contact=()=>g.capture().state.patrol
 const report={village}
 at(400)
 const reference=g.capture()
 agree(inspect(),beats,village)
 const relit=contact().events.find(e=>e.type==='Relit')
 assert(relit.range<=1.06)
 const cam=new T.PerspectiveCamera()
 for(const order of [[],[0],[0,1],[1,0]]){
  g.start()
  for(let i=1;i<=400;i++){
   g.advance(1)
   if(i%10===0||[57,84,156,171,222,258,398].includes(i)){
    for(const j of order){
     cam.position.set(...world.views[j].slice(0,3));cam.lookAt(...world.views[j].slice(3))
     world.update(1.05+i/60,0,cam,1);scene.updateMatrixWorld()
    }
   }
  }
  agree(inspect(),beats,'observer order '+order)
  assert.deepEqual(g.capture(),reference)
 }
 report.trace=beats;report.observerOrders=4
 for(const tick of [0,50,51,56,57,73,84,90,128,156,171,214,221,222,240,257,258,311,397,398]){
  at(tick);const v=g.capture();heir.restore(v)
  assert.deepEqual(heir.capture(),v)
  v.state.patrol.p.x=200 // No shared mutable point after restore.
  heir.advance(400-tick)
  agree(heir.read().events,beats,'restore '+tick)
  assert.deepEqual(heir.capture(),reference)
 }
 report.restores=20
 g.start(false);g.advance(1800)
 assert.deepEqual(inspect(),[[0,'Patrol']])
 g.start(false);g.act(2,false)
 assert(!g.read().sees.includes('Shrine road'));g.advance(3)
 assert.equal(g.read().target,null)
 at(90);g.act(0,true);g.advance(310)
 assert(inspect().some(e=>e[1]==='Already lit'));assert(!inspect().some(e=>e[1]==='Relit'))
 at(90);g.act('fuel',false);g.advance(150)
 assert.equal(g.read().mode,'Need flame');assert.equal(g.read().lamps[0],false)
 heir.restore(g.capture());heir.act('fuel',true);heir.advance(120)
 assert.equal(heir.read().lamps[0],true)
 at(90)
 assert.equal(street.kindle(0,actor.state.location,relit.flame,true),false)
 at(221)
 assert.equal(street.kindle(0,actor.state.location,relit.flame,false),false)
 assert.equal(street.kindle(0,actor.state.location,[0,800,0],true),false)
 const blocked=world.blocked
 world.blocked=()=>true
 assert.equal(street.kindle(0,actor.state.location,relit.flame,true),false)
 world.blocked=blocked
 at(240);g.act('delay',1.2)
 assert.equal(contact().checkDelay,.6)
 assert.equal(g.capture().rules.verification,1.2)
 heir.restore(g.capture());heir.advance(30)
 assert.deepEqual(heir.read().events.at(-2),[258,'Verified'])
 second.restore(heir.capture());second.act(1,false);second.advance(720)
 assert.deepEqual(second.read().events.slice(-6),[[852,'Aligning'],[867,'Tending'],[918,'Relit'],[918,'Checking'],[990,'Verified'],[990,'Returning']])
 g.advance(30);g.act(1,false);g.advance(720)
 assert.deepEqual(g.capture(),second.capture())
 report.bridge=second.read().events.slice(-8)
 console.log(JSON.stringify(report))
}
