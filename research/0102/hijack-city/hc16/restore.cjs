const r=require('./run.cjs'),assert=require('node:assert/strict'),fs=require('node:fs')
const {m,start,press,run,walk,enter,leg,collect,photo,file,haul,driveTo,elements}=r
const data=()=>JSON.parse(m.snapshot()).data
const sample=fs.readFileSync('HC09-Cafe.json','utf8')
let count=0
function resume(raw=m.snapshot()){
 const before=JSON.parse(raw).data
 m.reopen(raw)
 r.refresh()
 const after=data()
 for(let key of Object.keys(before))assert.deepEqual(after[key],before[key],key+' failed at '+count)
 count++
 return m.state()
}
let g=resume(sample)
assert.equal(m.actionName(),'Take coffee')
const pic=g.book.photos[0].image
press('e');walk();press('e');walk();press('e')
assert(g.inCar)
press('f');run(1.3);assert(g.trip.assist);g=resume();run(7)
assert.equal(m.actionName(),'Drop off Mira')
g=resume();assert.equal(g.balance,60)
press('e');g=resume();assert.equal(g.balance,95);assert.equal(g.trip.fare.stage,'arrived')
press('x')
enter('4')
for(let j=3;j<8;j++){leg();g=resume()}
assert.equal(g.transit.pay,80);press('x')
collect(2,4);g=resume();assert.equal(g.collection.earnings,120)
assert.equal(g.book.photos[0].image,pic)
photo();press('3');walk();press('e')
elements.hc3note.value='Frame intact at quay'
g=resume();assert(!elements.hc3desk.hidden);assert.equal(elements.hc3note.value,'Frame intact at quay')
m.submit();g=resume()
assert(g.complete);assert.equal(g.balance,475);assert.equal(g.book.reports[0].photos[0].image,pic)
assert.equal(g.book.reports[0].note,'Frame intact at quay')
assert(!g.collection.tip());assert(!g.unload());assert.equal(g.file('again'),'No open report')
assert.equal(g.balance,475)
console.log('Read café file. Resumed guided drive, paid the one fare, resumed bus at stop 4, tipped full load, filed original JPEG with caption. 475 coins.')
fs.writeFileSync('completed.json',m.snapshot())
start();enter('1');driveTo(12);press('e');run(.72)
g=resume();assert(g.collection.busy);run(1.04);assert.equal(g.collection.load,0);run(.06);assert.equal(g.collection.load,1)
start();enter('4');press('f');run(.74);g=resume();assert(g.transit.auto);run(5);assert(g.transit.ready);press('e');run(.84)
g=resume();assert(g.transit.busy);run(.64);assert.equal(g.transit.target.i,0);run(.04);assert.equal(g.transit.target.i,1)
console.log('Pickup, guided bus path and boarding resumed at partial time.')
start();press('2');press('f');run(1.35);resume();run(18);assert.equal(m.actionName(),'Enter truck');press('e');g=resume();driveTo(50);press('e');assert(g.paid)
press('v');run(7);g=resume();assert.equal(m.view(),0)
const q=m.snapshot();run(73);let outcome=data().district;resume(q);run(73);assert.deepEqual(data().district,outcome)
console.log('Walking, active truck, crew view and all four crew continuations match after 73 seconds.')
start()
for(let i=0;i<6;i++){
 press('m');resume();press(String(i+1));run(24);press('e')
 assert.equal(m.panel(),'trial')
 if(i===1)press('e')
 else if(i===4)press('e')
 else if(i===5){press('d');press('d');press('e')}
 else press('d')
 run(.53)
 let before=m.snapshot();resume(before);run(.91);const z=data().city
 resume(before);run(.91);assert.deepEqual(data().city,z)
 press('escape')
}
console.log('All six boards round-trip, including a held courier delivery, gem selection and a moving fish.')
start();g=resume(sample);let good=data()
for(let raw of ['{',sample.slice(0,-8),sample.replace('Mira','Miri'),sample.replace('"version":1','"version":2'),JSON.stringify({format:'hc09',data:{}})]){
 assert.throws(()=>m.reopen(raw));assert.equal(g,m.state());assert.deepEqual(data(),good)
}
console.log('Five corrupt or incompatible files declined without mutating play.')
console.log(count,'exact round trips')
