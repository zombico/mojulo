import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import {validate,compileMotion,basin,atTime,delta} from './motion.mjs'
import {compose,presets,forms,movements,materials,departures} from './library.mjs'
import {investigate,replay} from '../science/investigate.mjs'
const guest=JSON.parse(readFileSync(new URL('Undertow.json',import.meta.url)))
const sum=p=>p.nodes.reduce((total,n)=>{
 total[n.landing.material]++
 return total
},{water:0,stone:0,metal:0})
const tally=r=>sum(compileMotion(r))
const results=[...presets.map(p=>compose(p)),guest].map(r=>({title:r.title,...tally(r)}))
const keys=Object.keys,abs=Math.abs
let combinations=0,members=0,maxError=0,maxPositionError=0
// Independent numerical solution on the descending interval of each plane.
// No shared quadratic root, contact search or position evaluation code.
function checkContact(n,g){
 const [x,y,z]=n.start,[u,v,w]=n.velocity
 const height=t=>z+t*(w-g*t/2)
 const top=Math.max(0,w/g)
 let first=Infinity,hit
 for(const [radius,h,kind] of basin){
  let lo=top,hi=16
  if(height(top)<h)continue
  for(let i=0;i<46;i++){
   const m=(lo+hi)*.5
   if(height(m)>h)lo=m
   else hi=m
  }
  const t=(lo+hi)*.5
  const X=x+t*u,Y=y+t*v
  if(t<first&&X*X+Y*Y<=radius*radius){
   first=t;hit={kind,x:X,y:Y,z:h}
  }
 }
 assert.equal(n.landing.material,hit.kind)
 maxError=Math.max(maxError,abs(n.landing.dt-first))
 const p=n.landing.position
 maxPositionError=Math.max(maxPositionError,Math.hypot(hit.x-p[0],hit.y-p[1],hit.z-p[2]))
 members++
}
function checkPlan(r){
 const plan=compileMotion(r)
 for(const n of plan.nodes){
  checkContact(n,r.release.gravity)
  assert.equal(atTime(plan,n,plan.total).stage,'spent')
 }
 const n=plan.nodes[3]
 assert.deepEqual(atTime(plan,n,n.release).point,n.start)
 assert.deepEqual(atTime(plan,n,n.contact).point,n.landing.position)
 assert.equal(atTime(plan,n,n.contact).stage,'response')
 assert.ok(Math.hypot(...delta(atTime(plan,n,n.release-1e-7).point,n.start))<.00001)
 assert.ok(Math.hypot(...delta(atTime(plan,n,n.contact-1e-7).point,n.landing.position))<.00001)
 assert.deepEqual(atTime(plan,n,plan.hero),atTime(compileMotion(JSON.parse(JSON.stringify(r))),n,plan.hero))
}
for(const f of keys(forms))for(const m of keys(movements))for(const b of keys(materials))for(const d of keys(departures)){
 checkPlan(compose(['Exercise',f,m,b,d]))
 combinations++
}
checkPlan(guest)
assert.ok(maxError<1e-9&&maxPositionError<1e-9)
const r=compose(presets[2])
const base=compileMotion(r)
const paint=compileMotion({...r,material:materials['Moon ice']},base)
assert.equal(paint.nodes,base.nodes)
const wind=compileMotion({...r,release:{...r.release,gust:1}},base)
assert.equal(wind.sources,base.sources)
assert.notEqual(wind.nodes,base.nodes)
let unchangedTier=0,changedTier=0
for(const n of base.nodes){
 const a=wind.nodes[n.id]
 assert.deepEqual(atTime(base,n,base.hero),atTime(wind,a,wind.hero))
 assert.deepEqual(a.start,n.start)
 if(a.landing.position[2]===n.landing.position[2]){
  assert.ok(abs(a.landing.position[0]-n.landing.position[0]-n.landing.dt)<1e-10)
  unchangedTier++
 }else changedTier++
}
assert.ok(changedTier>0&&unchangedTier>0)
const strip=compileMotion({...r,release:{...r.release,carry:0}},base)
for(const n of base.nodes){
 const other=strip.nodes[n.id]
 for(let i=0;i<3;i++)
  assert.ok(abs(n.velocity[i]-other.velocity[i]-r.release.carry*n.parentVelocity[i])<1e-10)
}
const spun=compileMotion({...r,motion:{...r.motion,spin:.23}},base)
assert.equal(spun.sources,base.sources)
assert.notEqual(spun.nodes,base.nodes)
const changed=compileMotion({...r,motion:movements.Sway},base)
assert.notEqual(changed.sources,base.sources)
const raised=compileMotion(r,base,[[100,0,'stone']])
assert.equal(raised.sources,base.sources)
assert.notEqual(raised.nodes,base.nodes)
assert.equal(sum(raised).stone,raised.nodes.length)
for(const bad of [null,{}, {...r,samples:NaN},{...r,paths:[]},{...r,paths:Array(100).fill(r.paths[0])},
 {...r,release:{...r.release,gravity:0}}, {...r,material:{...r.material,inner:[0,1,2]}}])assert.throws(()=>validate(bad))
const instrument={
 revision:'phenomena/1',source:'motion.mjs · Sundial',frame:'metres, Z up',
 units:{water:'fragments',stone:'fragments',metal:'fragments'},
 assumptions:['Stepped horizontal basin','No drag or vertical blockers','Same paths, clock, impulse and seed'],
 observe:({recipe,carry})=>tally({...recipe,release:{...recipe.release,carry}})
}
const pair=investigate(instrument,{recipe:r,carry:0},{carry:1},'Transferring angular motion sends more fragments out over the water.')
const saved=JSON.parse(JSON.stringify(pair))
replay(instrument,saved)
assert.ok(pair.trial.result.water>pair.reference.result.water)
saved.trial.result.water++
assert.throws(()=>replay(instrument,saved))
const summary={combinations,additionalRecipe:guest.title,members,maxError,maxPositionError,results,
 sundialWind:{unchangedTier,changedTier},sundialCarry:[pair.reference.result,pair.trial.result]}
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({summary,pair},null,2)+'\n')
console.log('Phenomena',summary)
