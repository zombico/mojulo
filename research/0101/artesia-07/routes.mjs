import {start7,tick7,earth,floor7,d7,SKIFF,FIRE,TOWER,reopen7,save7} from './crossing.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const recordings={}
for(const id of ['Wing','Water','Sail','Ridge','Meadow']){
 let s=start7(),steps=[],marks={}
 function step(i={}){
  steps.push(i);tick7(s,i)
  if(s.rescues||steps.length>4200)throw Error('stranded '+id+' '+[s.x,s.z,s.y,s.mode,s.energy,s.log])
  if(!(steps.length%150)){const check=reopen7(save7(s));assert.deepEqual(check,s);s=check}
 }
 const mark=(n)=>marks[n]=steps.length
 function go(p,r=.32){
  let time=0
  while(d7(s,p)>r){
   if(time++>840)throw Error('blocked '+id+' -> '+p+' from '+[s.x,s.z,s.y,s.mode,s.energy,s.log])
   step({x:p[0]-s.x,z:p[1]-s.z})
  }
 }
 if(id==='Wing'){
  go(TOWER);assert(s.log.includes('tower'));mark('lookout')
  for(let k=0;k<50;k++)step()
  for(let k=0;k<36;k++)step({z:-1,x:.25,jump:k===23})
  mark('launch')
  for(let k=0;k<640;k++){
   if(s.z< -35.5)break;step({z:-1,x:(-s.x)/Math.max(1,s.z+42)-.15,jump:k===0})
   if(s.mode!=='glide')break
  }
  if(s.mode==="glide"){step({drop:true});while(s.mode==="air")step()}mark("land")
  assert(s.z< -13&&s.log.includes('glide'))
 }else if(id==='Sail'){
  go(SKIFF,4.06);step({use:true});assert.equal(s.mode,'sail');mark('board')
  for(let k=0;k<470&&s.z> -11.25;k++)step({z:-1,x:-.08})
  step({use:true});mark('land');assert.equal(s.mode,'foot')
 }else if(id==='Meadow'){
  go([-5.25,40.05]);mark('enter')
  for(let k=0;k<91;k++)step()
  for(let k=0;k<72;k++)step({x:-1,z:-.18,jump:k===5})
  assert.equal(s.mode,'foot');mark('leap')
  for(let k=0;k<88;k++)step()
  go([-11,38.7]);go([-5.75,29]);go([.8,19.9]);mark('beach');go([2,-21]);mark('land');assert(s.log.includes('swim'))
 }else if(id==='Water'){
  go([0,-19]);mark('land');assert(s.log.includes('swim'))
 }else{
  go([-29,21]);mark('road')
  for(let z=20;z>=-18;z-=2)go([-29+1.6*Math.sin(z*.27),z],.49)
  assert(!s.log.includes('swim')&&s.log.includes('climb'))
  go([-27,-27]);mark('land')
 }
 go(FIRE,2.5);step({use:true});assert(s.lit)
 console.log(id,s.t,marks,s.log,'rescues',s.rescues)
 recordings[id]={steps,marks}
}
writeFileSync('runs.json',JSON.stringify(recordings))

// Depart from the recorded inputs midway, with no change to the world or goal.
function fork(name,t){
 const s=start7()
 for(const i of recordings[name].steps.slice(0,t))tick7(s,i)
 return reopen7(save7(s))
}
function finish(s){
 for(let j=0;j<1300&&d7(s,FIRE)>2.6;j++)tick7(s,{x:-s.x,z:-42-s.z})
 tick7(s,{use:true});assert(s.lit);assert.equal(s.rescues,0)
 return s
}
const dive=fork('Wing',777)
tick7(dive,{drop:true})
for(let j=0;j<60;j++)tick7(dive)
assert.equal(dive.mode,'air')
tick7(dive,{jump:true});assert.equal(dive.mode,'glide')
finish(dive)
const overboard=fork('Sail',450)
tick7(overboard,{use:true});assert.equal(overboard.mode,'swim')
const returnTrip=reopen7(save7(overboard))
tick7(returnTrip,{use:true});assert.equal(returnTrip.mode,'sail')
const mooring={...overboard.boat}
finish(overboard);assert.deepEqual(mooring,overboard.boat)
const tired=fork('Water',494)
for(let j=0;j<960&&!tired.rescues;j++)tick7(tired)
assert.equal(tired.rescues,1);assert.equal(tired.mode,'foot');assert.deepEqual([tired.x,tired.z],tired.safe)
const fall=fork('Wing',480)
tick7(fall,{drop:true})
for(let j=0;j<180&&fall.mode==='air';j++)tick7(fall)
assert.equal(fall.mode,'foot')
assert.throws(()=>reopen7('{}'))
console.log('Reopened in motion, folded and redeployed, swam from a skiff, reboarded, recovered from exhaustion, released a grip and rejected a broken save.')
