const fs=require('fs'),assert=require('node:assert/strict')
const api={exports:{}}
const stub=fs.readFileSync('run.cjs','utf8').replace('const script=html',`const script=html.replace('return {snapshot,reopen,pcInput','return {zoneAt,planToggle,changeLots,visitWard,selectZone,snapshot,reopen,pcInput')`)
new Function('module','require',stub)(api,require)
const r=api.exports,{m,press,run}=r
const raw=()=>JSON.parse(m.snapshot()).data,stats=()=>m.state().south.stats
function click(k){r.elements['hc3'+k].listeners.click()}
function open(){press('g')}
function plot(tool,i){m.selectZone(tool);m.zoneAt(i)}
function exact(){
 const before=raw()
 m.reopen(m.snapshot());r.refresh()
 assert.deepEqual(raw(),before)
}
const blank=raw()
open();plot(0,20);assert.equal(stats().roads,1)
plot(0,10);plot(1,9);assert.equal(stats().people,4)
plot(3,11);assert.equal(stats().people,6)
plot(4,2);assert.equal(stats().people,8)
plot(6,10);assert.equal(stats().roads,2)
const budget=stats().budget
press('z');assert.equal(stats().people,6);assert.equal(stats().budget,budget+6)
press('y');assert.equal(stats().people,8);assert.equal(stats().budget,budget)
press('g')
let {southbank,...other}=raw();assert.deepEqual(other,blank)
exact()
console.log('Connected streets, required frontage, housing occupancy 4/6/8, grant, undo, redo, save and separate career passed.')
m.reset();r.refresh();press('e');press('e');press('f');run(2)
const fare=raw();open();click('example');assert(!stats().goal);plot(2,27);assert(stats().goal);run(5)
assert.deepEqual(raw().trip,fare.trip);press('g');exact();run(10);assert.equal(m.actionName(),'Drop off Mira')
console.log('Planned mid-fare. Resumed the saved automatic drive to Mira’s stop.')
m.reset();r.refresh();open();click('example');plot(2,27)
const approved=m.snapshot()
fs.writeFileSync('HC16-Southbank.json',approved)
const codec=fs.readFileSync('HC16.html','utf8')
const recheck=new Function(codec.slice(codec.indexOf('function checkText('),codec.indexOf('function encode(data)'))+';return checkText')()
for(let bad of ['x','.','...r...'.padEnd(35,'.').slice(0,34)+'t','rrrrrrr'+'ttttttt'+'rrrrrrr'+'ttttttt'+'rrrrrrr','r'.repeat(34)+'?']){
 let {check,...x}=JSON.parse(approved)
 x.data.southbank=bad
 assert.throws(()=>m.reopen(JSON.stringify({...x,check:recheck(JSON.stringify(x))})))
 assert.deepEqual(raw(),JSON.parse(approved).data)
}
click('visit');run(5);exact();run(12)
const p=m.state().foot
console.log('Walked from start through the gate',p)
assert(p.z< -18&&Math.abs(p.x)<1.4)
exact()
const g=m.state()
assert(!g.open(-10,-20,.48,false));assert(g.open(0,-30,.48,false))
assert(!g.open(30,-60,2.25,true));assert(g.open(0,-30,2.25,true))
press('w');run(1.8);r.release('w');exact()
assert(m.state().foot.z< -25)
console.log('Street collision, on-foot travel, reopening south of the gate and 5 invalid records passed.')
// Place the coupe on the existing centreline, then use player controls into the new neighbourhood.
m.reset();r.refresh();open();click('example');press('g')
const shift=m.state()
Object.assign(shift.trip.car,{x:0,z:-7,a:Math.PI})
Object.assign(shift.foot,{x:2.7,z:-7,a:Math.PI})
press('e');assert(shift.inCar)
press('w');run(2.55);r.release('w');press(' ');run(.55);r.release(' ')
const car=shift.trip.car
console.log('Drove through the gate and stopped at',car.z)
assert(car.z< -24&&car.z> -44)
exact()
const plan=m.state().south.lots
open();plot(6,Math.floor((-15-car.z)/10)*7+3);assert.equal(m.state().south.lots,plan)
press('g');press('x');assert(!m.state().driving);exact()
console.log('Parked inside the build, protected the street under the car, reopened on foot.')
