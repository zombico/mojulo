const r=require('./run.cjs'),{m,start,run,press,enter,walk,collect,photo,file,leg,release}=r,assert=require('node:assert/strict'),fs=require('node:fs')
let g,cycles=0
const data=()=>JSON.parse(m.snapshot()).data,fire=()=>g.units[0],med=()=>g.units[1]
function restore(raw=m.snapshot()){
 const before=JSON.parse(raw)
 m.reopen(raw);g=r.refresh()
 const after=data()
 if(before.format.endsWith('hc09'))delete after.occupations
 if(before.format.endsWith('hc10'))for(let k of ['fire-calls','ambulance-calls','office-temp'])delete after.occupations[k]
 for(const k of Object.keys(before.data))assert.deepEqual(after[k],before.data[k],k)
 cycles++
}
restore(fs.readFileSync('HC09-Cafe.json','utf8'));assert(g.trip.cafe.inside);restore()
restore(fs.readFileSync('HC10-Satchel.json','utf8'));assert.equal(g.mail.count,1)
console.log('HC09 and HC10 files opened. Every original field matched.')
function keep(){
 const {haul,collection,transit,inspection,trip,occupations,city}=data()
 return {haul,collection,transit,inspection,trip,mail:occupations['mail-round'],city}
}
let old=keep()
function arrive(){
 press('f');run(.48);assert(g.unit.auto);restore();run(10);assert(g.unit.ready,m.actionName())
}
function spray(){
 for(let n=0;n<3&&fire().busy;n++){
   while(fire().aim!==fire().sector)press(fire().aim<fire().sector?'d':'a')
   run(1.02)
 }
 assert(!fire().busy)
}
enter('7')
press('w');run(.55);release('w');assert(g.actor.z>g.unit.spec.home[1]);press(' ');run(.6);release(' ')
arrive();press('e');run(.5);assert.equal(fire().progress,0)
press('a');run(.51);assert(fire().progress>.16);restore();spray();assert.equal(fire().index,1)
arrive();press('e');press('a');run(.52);restore()
assert(Math.abs(fire().progress-.52/3)<.0001)
press('x');assert(!g.driving);restore()
let parked=fire().capture()
enter('8');arrive();press('e');run(.7);assert(med().busy);press('w');run(.1);release('w')
assert(!med().busy);assert.equal(med().progress,0)
press(' ');run(.34);release(' ');press('e');run(.78);restore();run(1.2);assert(!med().onboard);run(.04)
assert(med().onboard);assert.deepEqual(fire().capture(),parked);assert.deepEqual(keep(),old)
const checkpoint=m.snapshot()
fs.writeFileSync(process.argv[2]||'dispatch-test.json',checkpoint)
console.log('First fire out, second paused after 0.52 s. Patient loaded after interruption and mid-transfer reopen. HC10 job records unchanged.')
start();restore(checkpoint)
arrive();press('e');run(.94);restore();run(1.04);assert.equal(g.balance,60);run(.04)
assert.equal(g.balance,115);assert(!med().onboard);assert.deepEqual(fire().capture(),parked)
restore();run(1);assert.equal(g.balance,115);press('x')
const finished=med().capture()
enter('7');assert.equal(m.actionName(),'Resume hose');press('e');spray();arrive();press('e');spray()
assert.equal(g.balance,180);restore();run(3);assert.equal(g.balance,180);assert(!g.complete)
assert.deepEqual(med().capture(),finished);assert.deepEqual(keep(),old)
console.log('Clinic paid 55 and fire paid 65 exactly once. Neither changed the other occupation, the original jobs, mail, activities or fare.')
press('x');enter('5');press('f');run(10);press('e');press('x');assert.equal(g.balance,215)
press('6')
for(let j=2;j<=3;j++){
 walk();assert.equal(m.actionName(),'Post letter')
 for(let n=0;n<3&&g.mail.selected!==j;n++)press('q')
 press('e');run(1.28)
}
assert.equal(g.balance,250)
enter('4');for(let i=3;i<8;i++)leg();press('x')
collect(2,4);photo();file();assert(g.complete);assert.equal(g.balance,630);restore()
console.log('All original work finished after both services. Total 630 coins.')
restore(checkpoint)
press('x');assert(med().onboard);let other=med().capture();restore()
enter('7');press('e');spray();arrive();press('e');spray()
press('e');for(let j=0;j<3;j++){arrive();press('e');spray()}
assert.equal(fire().pay,130);assert.deepEqual(other,med().capture())
press('x');enter('8');arrive();press('e');run(2.1);press('e')
for(let j=0;j<2;j++){arrive();press('e');run(2.1)}
assert.equal(med().pay,110);restore()
console.log('Alternate order with patient parked, repeat calls and '+cycles+' total reopens passed.')
