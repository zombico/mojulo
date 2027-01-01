// Reference for the two local 07 games. Keep the actual 07 turn function
// and the saved seed table. No compression or 08 goal assembly.
import prior from '../07/results.json' with {type:'json'}
import {assemble} from '../07/weave.mjs'
import {start,turn} from '../07/game.mjs'
import {budget} from '../07/recover.mjs'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {map} from './worlds.mjs'

export function local(want,goal){
  const {origin,nodes}=prior.seed
  const plan={want,code:assemble(want,origin),nodes,goal,gas:budget}
  return {initial:start(),key:JSON.stringify,actions:want==='glass'?'VF':'HD',
    next:(s,right)=>turn(plan,s,right)}
}

// Released 3.3 mechanics operate on actual zone entries and original bus
// state. Only the unit movement and the 24-decision cutoff are supplied.
export async function release(root){
  const load=p=>import(pathToFileURL(join(root,'lib/graph',p+'.js')))
  const {composeMechanics,MECHANIC_KINDS}=await load('game/mechanics')
  const bus=await load('worlds/event-bus')
  function line(mission,at,world=map){
    const cards=mission==='exit'?[{kind:'reach-exit',at:[world.end,0,0],radius:.25}]:[
      {kind:'coins',pickups:world.coins.map(x=>({at:[x,0,0],radius:.25}))},
      {kind:'win-when',when:{var:'coins',gte:world.coins.length}}
    ]
    const {events,on}=composeMechanics(cards,{fall:'none'})
    const empty=bus.createBusState(events,events.entities)
    function contact(s,x,tick){
      const state=structuredClone(s.state)
      const {events:inbox,prev}=bus.deriveZoneEvents([{id:'player',position:[x,0,0]}],s.prev,events.sources)
      bus.processEvents(state,inbox)
      bus.processEvents(state,bus.watchEvents(state))
      assert.equal(state.metrics.dropped,0)
      const won=state.log.some(ev=>on[ev.type]?.end==='success')
      state.log.length=0
      return {state,prev,tick,x,status:won?'won':tick===budget?'timeout':'open'}
    }
    return {actions:'LR',initial:contact({state:empty},at,0),
      // The two selected mechanics have no timers, sequences or physics.
      key:({tick,x,state,prev,status})=>JSON.stringify([tick,x,status,prev,state.vars,
        state.entities.map(e=>e.on),state._watchPrev]),
      next:(s,r)=>contact(s,Math.max(0,Math.min(world.end,s.x+(r?1:-1))),s.tick+1)}
  }
  return {line,ids:MECHANIC_KINDS}
}

// Verify all reachable pairs. A state may be reached by several paths.
// A distinct compressed destination must be checked even if the reference
// was visited already. The reference's answer never reads the CCA table.
export function compare(ref,table){
  const known=new Map(),endings=new Set()
  let edges=0,minimum=null
  function walk(s,id){
    const key=JSON.stringify([ref.key(s),id])
    if(known.has(key))return known.get(key)
    assert.equal(table.outcome(id),s.status)
    let moves=''
    if(s.status==='open'){
      for(const [i,name] of [...ref.actions].entries()){
        const child=ref.next(s,!!i)
        edges++
        if(walk(child,table.step(id,!!i)))moves+=name
      }
    }else{
      endings.add(s.status)
      if(s.status==='won')minimum=Math.min(s.tick,minimum??Infinity)
    }
    assert.equal(table.moves(id),moves)
    const winning=s.status==='won'||!!moves
    known.set(key,winning)
    return winning
  }
  const winning=walk(ref.initial,table.root)
  assert.equal(winning,table.stats.winnable)
  return {pairs:known.size,edges,minimum,endings:[...endings].sort()}
}
