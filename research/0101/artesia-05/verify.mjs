import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {expedition,roadX,field,ground,points,anchors,shrines,distance} from './kingdom.mjs'
const matrix=[['athlan','letzo','khabar'],['athlan','khabar','letzo'],['letzo','athlan','khabar'],['letzo','khabar','athlan'],['khabar','athlan','letzo'],['khabar','letzo','athlan']]
const spaces=new Map()
function path(p,goal,hist){
 const key=hist.includes('storm')?(hist.length>=5?2:1):0
 if(!spaces.has(key)){
  const allowed=new Set()
  for(let x=-67;x<=68;x++)for(let z=-82;z<=72;z++)if(ground([x,z],hist)&&field(x,z).rim>.96)allowed.add((x+90)*200+z+100)
  spaces.set(key,allowed)
 }
 const walkable=spaces.get(key)
 const pos=k=>[Math.floor(k/200)-90,k%200-100]
 const start=(Math.round(p[0])+90)*200+Math.round(p[1])+100
 const search=[start],seen=new Map([[start,0]])
 for(let i=0;i<search.length;i++){
  let k=search[i]
  if(distance(pos(k),goal)<1.59){
   const out=[]
   for(;k!==start;k=seen.get(k))out.unshift(pos(k))
   return out
  }
  for(const d of [1,-1,200,-200,201,-201,199,-199]){
   const v=k+d
   if(!walkable.has(v)||seen.has(v))continue
   const [x,z]=pos(v),[a,b]=pos(k)
   if(!ground([(x+a)/2,(z+b)/2],hist))continue
   seen.set(v,k);search.push(v)
  }
 }
 throw Error('Cannot reach '+goal+' from '+p)
}
function run(order,capture){
 let s=expedition(),record=[],deaths=0
 const step=(i={})=>{
  const frame=s.t
  s.tick(i)
  if(s.rests>deaths)throw Error('Death at '+frame+' '+JSON.stringify(s.hist))
  if(capture)record.push(i)
 }
 const dist=p=>distance(s.hero.p,p)
 function go(goal){
  const way=path(s.hero.p,goal,s.hist)
  for(const p of way){
   for(let n=0;dist(p)>.18;n++){
    if(n>200)throw Error('blocked '+s.hero.p+' going to '+p+' target '+goal)
    if(s.dialog){step({use:true});continue}
    step({x:p[0]-s.hero.p[0],z:p[1]-s.hero.p[1],attack:s.foes.some(e=>e.hp>0&&dist(e.p)<2.7)})
   }
  }
 }
 const hear=()=>{while(s.dialog)step({use:true})}
 const rest=()=>{for(let n=0;n<26;n++)step()}
 function action(p,id){go(p);assert.equal(s.prompt()?.[0],id,'wanted '+id+' got '+s.prompt()+' at '+s.hero.p);step({use:true});hear()}
 function checkSave(){
  const q=expedition(s.saveData());assert.equal(q.saveData(),s.saveData());assert.equal(q.story.see().ward,s.has('ramba'))
 }
 action([-29.6,54.6],'stone')
 action([-38,28],'Carys')
 action([-21,32],'chest')
 action([-10,41],'rope')
 for(let n=0;n<10&&!s.dialog;n++){
  let e=s.foes.filter(o=>o.hp>0&&o.id!=='G').sort((a,b)=>dist(a.p)-dist(b.p))[0]
  if(!e)break
  for(let j=0;j<330&&!s.dialog&&e.hp>0;j++){
   const move=dist(e.p)>1.68
   step({x:move?e.p[0]-s.hero.p[0]:0,z:move?e.p[1]-s.hero.p[1]:0,attack:!move||dist(e.p)<2.6})
  }
 }
 assert.equal(s.dialog?.who,'Ramba');assert(!s.has('ramba'));assert(!s.story.see().ward)
 hear();assert(s.has('ramba'));checkSave()
 action([27,18],'town')
 go([33,22]);rest()
 for(let i=0;i<120&&!s.flags.gate;i++)step({guard:true})
 assert(s.flags.gate)
 function free(id){
  const where=points[shrines[id].where]
  for(let t=0;t<4&&s.stage(id)<3;t++){
   const i=shrines[id].key[s.stage(id)],p=anchors(id)[i]
   go(p)
   if(['khabar','letzo','storm'].includes(id)){
    const prev=s.stage(id)
    for(let k=0;k<200&&s.stage(id)===prev;k++)step(id==='letzo'?{attack:true}:{guard:true})
    assert(s.stage(id)>prev)
   }else{assert.equal(s.prompt()?.[0],'seal');step({use:true})}
  }
  assert.equal(s.stage(id),3)
  go(where)
  for(let t=0;t<42&&!s.has(id);t++)step({attack:true})
  assert(s.has(id));hear();checkSave()
 }
 free('storm')
 action([31,19],'Carys');checkSave()
 action([-38,28],'ferry');checkSave()
 for(const id of order){
  free(id)
  if(id==='athlan')action([-4,34],'arch')
  if(id==='letzo')action([49,43],'bell')
  if(id==='khabar'){action([-34.8,56],'skiff');checkSave();action([-10,-10],'letter')}
  checkSave()
 }
 free('crown')
 assert(s.flags.skiff&&s.flags.bell&&s.flags.arch)
 const crossing=record.length
 for(let z=-12;z<=52;z++){
  for(let n=0;dist([roadX(z),z])>.135;n++){
   if(n>180)throw Error('Bridge blocked '+z)
   step({x:roadX(z)-s.hero.p[0],z:z-s.hero.p[1]})
  }
  if(z===10)checkSave()
 }
 action([-29.6,54.6],'stone')
 assert(s.flags.home)
 checkSave()
 if(capture)writeFileSync('journey.json',JSON.stringify({record,crossing,expected:s.saveData()}))
 console.log(order.join(' '),s.t,'steps',s.hist,'rests',s.rests)
}
for(const [i,order] of matrix.entries())run(order,i===0)
// Small counterexamples use fixtures, independently of the six continuous runs.
const start=JSON.parse(expedition().saveData())
for(const bad of [{hp:999},{checkpoint:'glacier'},{p:[0,-20]},{flags:{skiff:true}},{hist:['storm']},{cuts:{letzo:2}},{foes:[0]}]){
 assert.throws(()=>expedition(JSON.stringify({...start,...bad})))
}
assert(!ground([-41,4],[]))
assert(ground([-41,4],['ramba','storm']))
assert(!ground(points.city,['ramba','storm','athlan','letzo']))
assert(ground(points.city,['ramba','storm','athlan','letzo','khabar']))
function fixture(p,fields={}){
 return expedition(JSON.stringify({...start,p,hist:['ramba','storm'],cuts:{storm:3},foes:[0,0,0,5],...fields}))
}
const wrong=fixture(anchors('athlan')[0])
wrong.tick({use:true})
assert.equal(wrong.stage('athlan'),0)
const ice=fixture(anchors('letzo')[0])
ice.tick({use:true})
assert.equal(ice.stage('letzo'),0)
for(let i=0;i<10;i++)ice.tick({attack:true})
assert.equal(ice.stage('letzo'),1)
const heat=fixture(anchors('khabar')[1],{hp:1,checkpoint:'town'})
for(let i=0;i<146;i++)heat.tick()
assert.equal(heat.stage('khabar'),0)
assert.equal(heat.rests,1)
assert.deepEqual(heat.hero.p,points.town)
assert.equal(heat.stage('storm'),3)
console.log('Save rejection, gates, incorrect actions, refuge and retained progress passed.')
