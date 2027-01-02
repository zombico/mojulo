import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {makeDistrict} from '../src/district.mjs'
import {bellwater} from '../src/bellwater.mjs'
import {landscape} from '../src/scene.mjs'
const h=makeDistrict(bellwater())
assert.deepEqual(h.roles,[])
const hashes=new Set()
for(let i=1;i<=500;i++){
 const g=h.spawn(i);assert(g.survey.connected);assert.deepEqual(g.jobs,{})
 assert.equal(h.spawn(i).plan,g.plan);hashes.add(g.plan)
 assert.deepEqual(g.save(),h.open(g.save()).save())
}
console.log('500 connected seeded plans checked,',hashes.size,'unique. No occupations installed.')
const g=h.spawn(1,true)
assert.equal(g.survey.roads,1)
function reject(fn){
 const before=g.save()
 assert.throws(fn);assert.deepEqual(g.save(),before)
}
reject(()=>g.edit(4,'h'));reject(()=>g.edit(7,'r'));reject(()=>g.edit(41,'p'))
g.edit(13,'r');g.edit(22,'r');g.edit(21,'h');g.edit(23,'s')
g.edit(31,'r');g.edit(40,'t')
reject(()=>g.edit(22,'.'))
g.back();assert.equal(g.plan[40],'.');g.back(true);assert.equal(g.plan[40],'t')
g.move(0,-20);g.move(-13,0);assert(g.walker.x> -6&&g.walker.x< -5)
g.move(5.8,0);g.move(0,-10);g.move(-10,0);reject(()=>g.edit(30,'h'))
g.move(10,0);g.move(0,30);g.toggle()
g.go(40);g.tick(1.258)
const snap=g.save(),resumed=h.open(snap)
assert.deepEqual(resumed.save(),snap);assert(resumed.path.length);assert(resumed.dusk)
resumed.tick(20);assert.equal(h.where(resumed.walker.x,resumed.walker.z),31)
assert.equal(resumed.destination,null)
console.log('One landing to a walkable town. Gate, road breaks, frontage, foot protection, building collision, undo, redo and mid-walk reopen passed.')
const demo=h.spawn()
demo.edit(3,'s');demo.edit(37,'r');demo.edit(46,'r');demo.edit(55,'r');demo.edit(54,'h');demo.edit(56,'p')
demo.toggle();demo.go(54);demo.tick(1.75)
write('Bellwater-North-Pier.json',JSON.stringify(demo.save(),null,2))
for(const x of [{format:'mojulo/hijack-city/hc15'},{plan:'r'},{plan:g.plan.replace('t','?')},{person:{...snap.person,x:900}},{person:{...snap.person,x:0,z:-10}},{seed:-1},{dusk:0},{jobs:{delivery:{}}},{destination:99}]){
 reject(()=>h.open({...snap,...x}))
}
console.log('Nine invalid or incompatible inputs rejected. Prior district preserved.')
for(const seed of [1,14,65]){
 const g=h.spawn(seed)
 for(let i=0;i<63;i++){
   let v=h.open(g.save());v.go(i);v.tick(40)
   const target=h.grid.cell(g.survey.access[i]??i)
   assert(Math.hypot(target.x-v.walker.x,target.z-v.walker.z)<.8,'route '+seed+' / '+i)
 }
 assert(landscape(h,g).every(Number.isFinite))
}
console.log('189 parcel routes tested across three islands, including building approaches.')
const alt=makeDistrict({id:'outpost',columns:4,rows:3,tile:6,gate:0,tiles:{r:{},'.':{},k:{half:2}},generate:()=> 'rr..'+'.k..'+'....'})
const a=alt.spawn()
a.go(5);a.tick(10)
assert.equal(alt.where(a.walker.x,a.walker.z),1)
assert.throws(()=>h.open(a.save()));assert.deepEqual(a.jobs,{})
console.log('Second headless 4 × 3 district works with its own tile set and no job code.')
const html=read('HC17-Bellwater.html','utf8').split('<script>')[1]
assert(!/createShiftBus|lowerShift|buildBus|assessPhoto|deskAction|makeOffice|createShift\(|makeMail|makeResponse|fetch\(/.test(html))
console.log('Standalone script contains no shift, evidence, HC occupations or network requests.')
