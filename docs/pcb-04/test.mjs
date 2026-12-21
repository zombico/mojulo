import assert from 'node:assert/strict'
import {machine,diagnose} from './engine.mjs'
import {events,replay,places} from './tour.mjs'
import {writeFileSync} from 'node:fs'
const auto=replay(),manual=replay(events,'scheduled'),unread=replay(events,'unread')
assert.deepEqual(auto,replay())
function summary(rows){
 const sum=fn=>rows.reduce((n,r)=>n+fn(r),0)
 return {steps:rows.length,full:sum(r=>r.trace.length),runs:sum(r=>r.reviews),
   changedAfterOpening:sum(r=>r.changed),incorrect:sum(r=>r.errors.length),freshSeatDifferences:sum(r=>r.auditErrors.length),
   revisionOnlyErrors:sum(r=>r.stale.length),revisionOnlyWrongSteps:sum(r=>Number(!!r.stale.length)),
   revisionOnlyWrongPermission:sum(r=>r.wrongPermission.length),
   seatChecks:sum(r=>Object.keys(r.evidence).length),falseStarts:sum(r=>r.blind.length)}
}
assert.equal(auto[1].reviews,0)
assert.equal(auto[2].answers['B.go'],'Hold · too fast')
assert.equal(auto[3].accepted,false)
assert.equal(auto[3].revision,0)
assert.equal(auto[3].reviews,0)
assert.equal(auto[4].answers['B.go'],'Hold · retime')
assert.equal(auto[4].answers['A.go'],'Play')
assert.equal(auto[4].answers['B.light'],'violet')
assert.equal(auto[5].answers['B.go'],'Play')
assert.equal(auto[10].answers['A.go'],'Hold · unknown')
assert.equal(auto[12].reviews,1)
assert.equal(auto[12].changed,0)
assert.equal(auto[13].answers['A.go'],'Hold · expired')
assert.equal(auto[15].reviews,0)
assert.deepEqual(manual[19].blind,['B'])
assert.deepEqual(auto[19].evidence.B.suspects,['B.reflection'])
assert.equal(auto[19].answers['B.go'],'Hold · witness conflict')
assert.equal(auto.at(-1).answers['B.go'],'Play')
assert.equal(summary(auto).falseStarts,0)
assert.equal(summary(auto).freshSeatDifferences,0)
assert.deepEqual(unread[22].blind,['B'])
assert.deepEqual(auto[22].evidence.B.suspects,['B.contrast'])
assert.equal(auto[1].evidence.B,undefined)
assert.equal(summary(auto).incorrect+summary(manual).incorrect,0)
// Previously read input masks a second, unmodelled consequence.
// The event is visible to the trust rule but this other rule never reads it.
const example={trust:r=>r('report')==='accepted',hide:r=>r('cover')===true}
const m=machine(example)
m({cover:true,report:'accepted'})
const masked=m({cover:true,report:'spoiler'})
assert.equal(masked.answers.hide,true)
assert.equal(masked.trace.find(x=>x.key==='hide').ran,false)
assert.deepEqual(diagnose({a:0,b:0},{a:1,b:1},f=>f.a||f.b),[])
const check=machine({out:r=>r('choose')?r('x'):r('y')})
check({choose:true,x:3,y:6})
assert.equal(check({choose:false,y:6}).answers.out,6)
assert.equal(check({choose:false,x:9,y:6}).trace[0].ran,false)
assert.throws(()=>check({choose:true}),/Undeclared/)
assert.equal(check({choose:false,y:6}).trace[0].ran,false)
assert.throws(()=>machine({a:r=>r('b'),b:r=>r('a')})({}),/Cycle/)
// Randomize changes and simultaneous edits. No scheduled example names.
let seed=19041
const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296*n|0)
const variants={width:[null,100,280,420,500],angle:[null,5,20,35],lag:[0,1,2],fixed:[null,4,6],reflection:[true,false],contrast:[55,75,90,98],report:['agreed','missing','conflict'],until:[null,4,9],tuck:[0,20],gel:['red','green']}
const fields=Object.keys(variants)
const generated=[]
for(let i=0;i<2000;i++){
 const changes={},edits={}
 for(let j=rand(4);j>=0;j--){
   const f=fields[rand(fields.length)],key=places[rand(2)]+'.'+f
   const target=['fixed','gel','tuck'].includes(f)?edits:changes
   target[key]=variants[f][rand(variants[f].length)]
 }
 if(rand(5)===0)edits['shared.beat']=rand(10)
 if(rand(6)===0)changes.tick=Math.floor(i/15)
 generated.push(['trial',changes,Object.keys(edits).length?edits:null])
}
const stress=replay(generated)
assert.equal(summary(stress).freshSeatDifferences,0)
assert.equal(summary(stress).incorrect,0)
// Negative control. A side caption exists in neither the rules nor the
// synthetic seat. Even a full rerun of both misses it.
const unseen=replay([events[0],['Third route gets an early caption',{'B.sideCaption':true}]])[1]
assert.equal(unseen.answers['B.go'],'Play')
assert.equal(unseen.facts['B.sideCaption'],true)
assert.equal(unseen.auditErrors.length,0)
assert.equal(unseen.reviews,0)
const report={automatic:summary(auto),unread:summary(unread),scheduled:summary(manual),stress:summary(stress),stressUnread:summary(replay(generated,"unread"))}
console.log(report)
writeFileSync(new URL('results.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
