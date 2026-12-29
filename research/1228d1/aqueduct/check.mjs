import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bearing} from '../../../control/lib/graph/rupa/bearing.js'
import {fracture} from './cuts.mjs'
import {run,menu,releaseAt,deckZ,halfSpan} from './section.mjs'
function close(a,b,tol=1e-6){assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tol,a+' != '+b)}
const left={id:'L',x:-1.75,half:.25,limit:2e5},right={...left,id:'R',x:1.75}
const load=[{mass:100,x:0}],both=[left,right]
assert.equal(bearing(load,[]).mode,'drop')
assert.equal(bearing(load,[left]).mode,'tip')
assert.equal(bearing([{mass:100,x:-1.6}],[left]).mode,'hold')
const proof=bearing([...load,{mass:100,x:1.5}],both,10)
close(proof.contacts[0].N,2000*1/3.5)
close(proof.contacts[1].N,2000*2.5/3.5)
assert.throws(()=>bearing(load,[left,left]))
assert.throws(()=>bearing([{mass:0,x:0}],both))
const m=fracture()
close(m.reduce((v,q)=>v+q.v,0),.76*.96*3.58,.0002)
assert.deepEqual(m,fracture())
assert.ok(m.every(c=>c.faces.some(f=>f[0]===1)))
const base=run(),clean=run([],2.4,true)
close(base.history[0].contacts[1].N,60429.6)
assert.ok(clean.joules>base.joules)
assert.equal(base.rest.contacts[1].id,'east bed')
assert.equal(run(['lock']).reload(200).mode,'overload')
assert.equal(run(['west']).phases.length,1)
assert.equal(run(['west','shore']).phases.length,2)
let cases=0,maxEnergyDiff=0,plans=0,records=0
const groups={}
const point=(pose,x,h)=>[pose.p+(x-(pose.local??pose.p))*Math.cos(pose.a)+h*Math.sin(pose.a),pose.z+h*Math.cos(pose.a)-(x-(pose.local??pose.p))*Math.sin(pose.a)]
for(let i=0;i<64;i++){
 const orders=Object.keys(menu).filter((k,n)=>i&(1<<n))
 if(orders.reduce((s,k)=>s+menu[k],0)>5||orders.includes('lift')&&orders.includes('lock')||orders.includes('sleeve')&&orders.includes('east')){
  assert.throws(()=>run(orders));continue
 }
 plans++
 for(let step=-48;step<=48;step++)for(const clear of [true,false]){
  const s=run(orders,step/20,clear)
  cases++
  groups[s.mode]=(groups[s.mode]||0)+1
  assert.equal(s.rest.mode,'hold')
  for(const r of [...s.history,s.initial,...s.phases.map(a=>a.rest),s.reload(200,0)]){
   if(!r.contacts.length)continue
   close(r.contacts.reduce((v,c)=>v+c.N,0),r.W)
   close(r.contacts.reduce((v,c)=>v+c.at*c.N,0),r.W*r.x)
   for(const c of r.contacts){assert.ok(c.N>=0);assert.ok(Math.abs(c.x-c.at)<=c.half+1e-6)}
  }
  for(const at of [releaseAt,s.impact,...s.phases.flatMap(q=>[q.begin,q.at])]){
   const p=s.pose(at-1e-8),q=s.pose(at+1e-8)
   for(const x of [-halfSpan,halfSpan]){
    const a=point(p,x,0),b=point(q,x,0)
    close(a[0],b[0],.00001);close(a[1],b[1],.00001)
   }
  }
  const pose=s.pose(s.settled+.01)
  for(const c of s.rest.contacts){
   const local=(c.at-pose.p)/Math.cos(pose.a)+(pose.local??pose.p)
   const q=point(pose,local,0)
   close(q[0],c.at);close(q[1],c.top??deckZ)
   assert.ok(Math.abs(local)<=halfSpan+.00001)
  }
  // Compare the integrated first rotation to loss of gravitational potential.
  const potential=p=>s.loads.reduce((v,q)=>v+q.mass*9.81*point(p,q.x,q.z)[1],0)
  const delta=potential(s.pose(0))-potential(s.pose(s.impact))
  maxEnergyDiff=Math.max(maxEnergyDiff,Math.abs(s.joules-delta))
  close(s.joules,delta,2)
  close(potential(s.pose(0))-potential(pose),s.joules+s.phases.reduce((v,q)=>v+q.energy,0),2)
 }
}
for(const name of ['preserve','repair','dismantle','demolition','traverse']){
 const rows=readFileSync(new URL('./trials/'+name+'.jsonl',import.meta.url),'utf8').trim().split('\n').map(s=>JSON.parse(s))
 assert.ok(rows.length<=8)
 for(const [i,r] of rows.entries()){
  const s=run(r.commands)
  assert.equal(i+1,r.attempt)
  for(const k of ['cost','cart','mode','crushed','gone'])assert.deepEqual(s[k],r[k])
  assert.equal(s.end.pivot,r.pivot)
  assert.deepEqual(s.history.map(x=>Object.fromEntries(x.contacts.map(c=>[c.id,[+(c.N/1000).toFixed(3),c.limit/1000]]))),r.loads)
  records++
 }
}
console.log({cases,plans,groups,maxEnergyDiff,records,chunks:m.length})
