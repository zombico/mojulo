// Additional validation outside the paid visit. Check the archived 3.3
// controller against the branch, then vary the stimulus and response.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {readFileSync,readdirSync} from 'node:fs'
import {engine,hz,frames,turns,revision,card,run,responder} from './duel.mjs'
import {ask,calls,tune,transfer,meets} from './study.mjs'
import {lowerCues} from '../../../../control/lib/graph/playscape/ui/cues.js'
import {createBusState,processEvents,stepTime} from '../../../../control/lib/graph/worlds/event-bus.js'

const [release,dir]=process.argv.slice(2)
for(const file of ['worlds/controllable/compose','worlds/controllable/mind','worlds/controllable/combat-melee',
  'worlds/controllable/combat-hit','worlds/controllable/rules-platform','gameworld/combos','gameworld/feel/lower','gameworld/feel/cards']){
  const path='lib/graph/'+file+'.js'
  assert.deepEqual(readFileSync(join(release,path)),execFileSync('git',['show',revision+':control/'+path]))
}
const old=await engine(release),now=await engine('control')
assert.deepEqual(old.guard,now.guard)
assert.equal(turns,24)
assert.equal(readdirSync(dir).length,12)
const data={},trials={}
let comparisons=0
const played=[]
const find=(r,event)=>r.events.find(e=>e[1]===event)?.[0]
function check(settings,r){
  const other=run(old,settings)
  assert.deepEqual(r,other)
  // Recover the result directly from the native event order and health.
  const hit=find(r,'hit'),parry=find(r,'parry')
  const within=hit!=null&&parry!=null&&hit>parry&&hit-parry<hz*now.guard.riposte
  const result=r.hp[0]===0?'defeat':hit==null?'timeout':within?'riposte':'ordinary'
  assert.equal(r.outcome,result)
  assert.equal(r.turn,Math.ceil(r.frame/frames))
  assert(r.turn<=turns)
  comparisons++
}
const read=file=>readFileSync(join(dir,file),'utf8')
for(const [i,name] of calls.entries()){
  assert.equal(read((i+1)+'.request'),name)
  const answer=ask(now,name,data,(s,r)=>{
    check(s,r)
    if(name==='transfer')played.push([s,r])
  })
  assert.deepEqual(JSON.parse(read((i+1)+'.json')),{turns,...answer})
  data[name]=answer.data
  trials[name]=answer.trials
}
assert(data.objective.every(x=>x.controls.map(t=>t.outcome).join()==='ordinary,defeat,timeout'))
assert.equal(data.start.common.length,0)
assert(data.mistake.every(x=>x.pass===(x.opening!=='miss')))
assert(data.repair.cases.concat(data.transfer).every(c=>c.pass))
assert.equal(comparisons,Object.values(trials).reduce((x,y)=>x+y,0))
const chosen={...data.repair.best,lead:data.signal.lead,delay:2}
const tempos=[...tune,...transfer].sort((a,b)=>a-b)
const openings=['read','early','miss']
const sweep=[]
for(const delay of [1,2,3]){
  for(const opening of openings){
    let pass=0
    for(let n=42;n<=72;n++){
      const settings={...chosen,duration:n/hz,opening,delay}
      const r=run(now,settings)
      check(settings,r)
      if(meets(r,opening))pass++
    }
    sweep.push({delay,opening,pass,of:31})
  }
}
assert(sweep.every(row=>row.delay===2?row.pass===31:row.pass<31))

// Test every sequence of guard or wait until the last first hit. Give
// every blind policy immediate knowledge of a parry so it can counter.
const lastFrame=Math.max(...tempos.map(duration=>find(run(now,{...chosen,duration,opening:'idle'}),'hurt')))
const horizon=Math.ceil(lastFrame/frames)
assert.equal(horizon,7)
const blind={tried:2**horizon,best:0,strategy:null,successes:[]}
for(let mask=0;mask<blind.tried;mask++){
  const keys=Array.from({length:horizon},(_,i)=>(mask>>i)&1?'G':'.').join('')
  const successes=tempos.filter(duration=>{
    let fired=false
    const r=run(now,{...chosen,duration},({turn,parried})=>{
      if(parried&&!fired){fired=true;return 'F'}
      return keys[turn-1]??'.'
    })
    return meets(r,'read')
  })
  if(successes.length>blind.best)Object.assign(blind,{best:successes.length,strategy:keys,successes})
}
assert(blind.best<tempos.length)

// Send actual parries to the existing game's event bus. No result travels
// back into combat. Measure emitted instructions, not pixels or GPU work.
function effect(orchestrate){
  const cues=orchestrate?[{id:'flash',when:{on:'parry'},then:{vfx:{
    orchestrate,who:'p',event:'parry',world:'kurotani'
  }}}]:[]
  const bus=createBusState(lowerCues({cues}))
  let last=0
  const emit=(frame,kind)=>{
    if(kind!=='parry')return
    processEvents(bus,stepTime(bus,(frame-last)/hz))
    processEvents(bus,[{type:'parry'}])
    last=frame
  }
  const finish=()=>{
    processEvents(bus,stepTime(bus,5))
    return bus._ctrlOps??[]
  }
  return {emit,finish}
}
const feedback={}
for(const id of [null,'moment.sparks','look.ice']){
  let operations=0
  for(const [s,baseline] of played){
    const fx=effect(id)
    const r=run(now,s,responder(s),fx.emit)
    assert.deepEqual(r,baseline)
    const ops=fx.finish()
    assert.equal(ops.length>0,!!id)
    operations+=ops.length
  }
  feedback[id??'off']={runs:played.length,operations}
}
const examples=Object.fromEntries(openings.map(opening=>[opening,run(now,{...chosen,duration:.8,opening})]))
const noSignal=run(now,{...chosen,duration:.8,lead:0})
assert.equal(noSignal.outcome,'defeat')
const defaults=run(now,{duration:.8,lead:chosen.lead,opening:'miss'})
assert.equal(defaults.outcome,'defeat')
const {objective,start,signal,mistake,repair,transfer:extra}=data
console.log(JSON.stringify({revision,card,guard:now.guard,turns,hz,frames,trials,comparisons,
  objective,start,commonThresholds:signal.common,chosen,mistake,repair,transfer:extra,
  sweep,blind,feedback,noSignal,defaults,examples},null,2))
