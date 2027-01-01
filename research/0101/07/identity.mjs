// Independent boundary test. Place two copies of the same released watcher
// around one pilot. At most one is in range on any sampled tick.
import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {trace} from './audit.mjs'
const base=pathToFileURL(resolve(process.argv[2],'control/lib/graph')+'/')
const load=p=>import(new URL(p+'.js',base))
const {composeLive}=await load('worlds/controllable/compose')
const {lowerMechanic}=await load('game/mechanics')
const bus=await load('worlds/event-bus')
const file=name=>join(process.argv[3],name+'.json')
const read=name=>JSON.parse(readFileSync(file(name)))
const {g,terminal,dt}=read('source').rig
const {nodes}=read('seed'),E=composeLive()
const goal=lowerMechanic(terminal.kind,terminal,{})
const ids=['1','2']
function oracle(input){
  const world=E.createWorld({entities:[
    {id:'p',pilotable:true,rule:{type:'platform',speed:0,eye:0,collideHeight:1.7},
      body:{type:'mesh',hittable:true,hp:100},transform:{pos:[0,0,0],heading:0}},
    ...ids.map(id=>({...structuredClone(g),id,transform:{pos:[-6,0,0],heading:0}}))]})
  let prev=E.castFacts(world).prev
  const state=bus.createBusState(goal.world)
  for(let i=0;i<input.length;i++){
    for(const id of ids){
      const guard=world.byId[id]
      guard.transform.pos=[input[i]===id?-6:-40,0,0]
      guard.transform.heading=0
    }
    E.stepWorld(world,{},dt,{ground:()=>0})
    const facts=E.castFacts(world,prev)
    prev=facts.prev
    bus.processEvents(state,facts.events)
    bus.processEvents(state,bus.watchEvents(state))
    if(state.log.some(e=>goal.on[e.type]?.end==='fail'))return i+1
  }
  return 0
}
function separate(input){
  const indices=[0,0],limit=nodes.find(n=>n.broken).count
  for(let i=0;i<input.length;i++){
    ids.forEach((id,j)=>{indices[j]=nodes[indices[j]].to[Number(input[i]===id)]})
    if(indices.reduce((sum,k)=>sum+nodes[k].count,0)>=limit)return i+1
  }
  return 0
}
// Make identity earn its place. The interventions have identical visibility.
// Select before seeing any six-beat tests. The two representations are supplied.
const merged=input=>trace(nodes,input.replaceAll('2','1')).stop
const measures={merged,separate}
function choose(controls){
  return Object.keys(measures).find(key=>controls.every(({input,actual})=>measures[key](input)===actual))
}
const examples=['11111','12221'].map(input=>({input,union:input.replaceAll('2','1'),
  actual:oracle(input),merged:merged(input),each:separate(input)}))
assert.deepEqual(examples.map(x=>x.actual),[0,5])
const selected=choose(examples)
assert.equal(selected,'separate')
const report={cases:729,mergedErrors:0,perObserverErrors:0,selected,examples}
for(let i=0;i<report.cases;i++){
  const input=i.toString(3).padStart(6,'0'),actual=oracle(input)
  if(actual!==merged(input))report.mergedErrors++
  if(actual!==measures[selected](input))report.perObserverErrors++
}
assert.equal(report.perObserverErrors,0)
assert(report.mergedErrors>0)
console.log(report)
writeFileSync(file('identity'),JSON.stringify(report,null,2)+'\n')
