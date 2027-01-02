const T=await import(JSON.parse(readFileSync('base/Artesia-06.html','utf8').split('<script type="importmap">')[1].split('</script>')[0]).imports['three-core'])
import {cap,air7} from './crossing.mjs'
import {readFileSync} from 'node:fs'
const A=Function('T','cap','air7',readFileSync('arms.js','utf8')+';return arms9()')(T,cap,air7)
import assert from 'node:assert/strict'
const near=(x,y,e=1e-6)=>assert(Math.abs(x-y)<e,[x,y].toString())
const wait=(s,n)=>{for(let j=0;j<n;j++)A.advance(s)}
const until=(s,mode)=>{for(let t=0;t<370&&s.action!==mode;t++)A.advance(s);assert.equal(s.action,mode)}
for(let k=0;k<2;k++){
 const demo=A.newState(k)
 let maxSpan=0,minSpan=100
 while(demo.t<A.length){
  const p=A.solve(demo)
  for(const v of Object.values(p))if(v?.isVector3)assert(v.toArray().every(Number.isFinite))
  for(const a of [p.r,p.l]){
   near(a.start.distanceTo(a.elbow),.314)
   near(a.elbow.distanceTo(a.wrist),.268)
   near(a.wrist.distanceTo(a.grip),.067)
  }
  near(p.edge.distanceTo(p.tip),.785)
  if(p.inHand)near(p.r.grip.distanceTo(p.pommel),0)
  if(demo.action==='hold'){
   near(p.r.grip.distanceTo(p.string),0)
   near(p.l.grip.distanceTo(p.bowGrip),0)
   const d=p.restPoint.distanceTo(p.string)
   maxSpan=Math.max(d,maxSpan);minSpan=Math.min(d,minSpan)
  }
  A.advance(demo)
 }
 assert.deepEqual(demo.events,[[82,'cut',0],[578,'shot',10]])
 console.log('Outfit',k,'full draw',minSpan,maxSpan,'events',demo.events)
 // Independently try each stroke. Make the other two miss by moving the rope.
 for(let i=0;i<3;i++){
  const s=A.newState(k,false)
  A.rope.x=2.25
  for(let j=0;j<=i;j++){
   if(i===j)A.rope.x=0
   A.command(s,'cut');until(s,'ready')
   assert.equal(s.cuts,+(j===i))
  }
  assert.equal(s.cut.index,i)
  console.log('Contact',i,'at height',s.cut.z.toFixed(3))
 }
 const t=A.newState(k,false)
 A.command(t,'bow');until(t,'hold');wait(t,29);A.command(t,'cancel');wait(t,72)
 assert.equal(t.action,'bow');assert.equal(t.shots.length,0)
 A.command(t,'bow');until(t,'hold');t.assist=false;t.aim.set(-2.9,9.2,1.4);A.command(t,'up')
 wait(t,60);assert.equal(t.hit.score,0)
 A.command(t,'cut');until(t,'ready');assert.equal(t.cuts,1)
 let hits=0
 for(let i=0;i<12;i++){
  const trial=A.newState(k,false)
  wait(trial,i*43);A.command(trial,'bow');until(trial,'hold');A.command(trial,'up');wait(trial,60)
  hits+=trial.hits
 }
 console.log('Assisted impacts over 12 start phases',hits)
 assert(hits>=10)
}
