// Same tape for every start. A world stops consuming inputs on its first win.
// The breadth-first search folds only complete states at the same turn.
import assert from 'node:assert/strict'
import {simulateConcept} from '../../../control/lib/world/concept.js'
import {rehearseChoices} from '../../../control/lib/world/choices.js'

export function trial(play,at,keys) {
  return rehearseChoices({...play,trials:[{at,keys}]}).results[0]
}

export function compare(play,places=Object.keys(play.locations),limit=250000) {
  const {rules:{initial,next,actions,win,lose},locations}=play
  const names=Object.keys(initial)
  const step=(initial,next)=>simulateConcept({initial,next,steps:1}).trace[1].state
  const cache=new Map()
  function move(state,turn,action){
    if(!state)return null
    const id=JSON.stringify([turn,action,...names.map(k=>state[k])])
    if(cache.has(id))return cache.get(id)
    const s=step({...state,turn,action},next)
    const {victory,defeat}=step({...s,victory:false,defeat:false},{victory:win,defeat:lose})
    assert(!(victory&&defeat))
    const result=defeat?false:victory?null:s
    cache.set(id,result)
    return result
  }
  let checked=0, frontier=[{keys:'',states:places.map(at=>({...initial,...locations[at]}))}]
  for(let turn=1;turn<=24 && frontier.length;turn++){
    const visited=new Set(),queue=[]
    for(const {keys,states} of frontier){
      if(checked===limit)return {places,checked,status:'capped'}
      checked++
      for(let i=0;i<actions.length;i++){
        const after=[]
        for(const state of states){
          const s=move(state,turn,i)
          if(s===false)break
          after.push(s)
        }
        if(after.length!==places.length)continue
        const tape=keys+actions[i]
        if(after.every(s=>s===null)){
          for(const at of places)assert.equal(trial(play,at,tape).outcome,'win')
          return {places,checked,status:'found',tape}
        }
        // turn and action are overwritten on the next step.
        const key=JSON.stringify(after.map(s=>s && names.map(n=>s[n])))
        if(visited.has(key))continue
        visited.add(key)
        queue.push({keys:tape,states:after})
      }
    }
    frontier=queue
  }
  return {places,checked,status:'none'}
}

// Only try changes at inputs that were actually consumed. Keep every other
// input intact, even if an earlier ending makes some later keys irrelevant.
export function reversals(play) {
  const rows=[]
  for(const {at,keys} of play.trials){
    const r=trial(play,at,keys)
    if(!['win','loss'].includes(r.outcome))continue
    for(let i=0;i<r.turn;i++)for(const k of play.rules.actions){
      if(keys[i]===k)continue
      const changed=keys.slice(0,i)+k+keys.slice(i+1)
      const t=trial(play,at,changed)
      if(t.outcome!==(r.outcome==='win'?'loss':'win'))continue
      assert.deepEqual(r.trace.slice(0,i+1),t.trace.slice(0,i+1))
      const [good,bad]=r.outcome==='win'?[r,t]:[t,r]
      rows.push({at,turn:i+1,win:good.keys,loss:bad.keys})
    }
  }
  return rows
}
