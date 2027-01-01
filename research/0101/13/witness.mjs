// Exact search on a finite set of deterministic starts. All selectors may
// count turns. Only the search and verifier know which world is running.
import assert from 'node:assert/strict'
import {simulateConcept} from '../../../control/lib/world/concept.js'
import {trial} from '../12-rails/probe.mjs'

const step=(initial,next)=>simulateConcept({initial,next,steps:1}).trace[1].state
const group=(items,key)=>{
  const bins=new Map()
  for(const item of items){
    const k=key(item)
    if(!bins.has(k))bins.set(k,[])
    bins.get(k).push(item)
  }
  return [...bins.values()]
}
const view=(state,fields)=>JSON.stringify(fields.map(k=>state[k]))
const budget=24

// A policy is a lookup on the allowed observations and the input number.
// Reject contradictory prescriptions. Re-run from the beginning using only
// those observations to choose every key, stopping at each first ending.
export function verify(play,tapes,{fields,mode,keys,resume}){
  const table=new Map()
  function address(trace){
    const visible=mode==='fixed'?[]:mode==='opening'?trace.slice(0,1):
      mode==='history'?trace:trace.slice(-mode)
    return JSON.stringify([trace.length,visible.map(s=>view(s,fields))])
  }
  for(const at of Object.keys(play.locations)){
    const tape=tapes[at],r=trial(play,at,tape)
    assert.equal(r.outcome,'win')
    assert.equal(r.turn,tape.length)
    const prior=resume[at]??''
    assert.ok(tape.startsWith(prior))
    for(let i=prior.length;i<tape.length;i++){
      const id=address(r.trace.slice(0,i+1))
      assert.ok(keys.includes(tape[i]))
      if(table.has(id))assert.equal(table.get(id),tape[i])
      table.set(id,tape[i])
    }
  }
  for(const at of Object.keys(play.locations)){
    let tape=resume[at]??''
    let trace=tape?trial(play,at,tape).trace:[trial(play,at,keys[0]).trace[0]]
    while(true){
      const key=table.get(address(trace))
      assert.ok(key)
      tape+=key
      const r=trial(play,at,tape)
      if(r.outcome!=='open'){
        assert.equal(r.outcome,'win')
        assert.equal(tape,tapes[at])
        break
      }
      trace=r.trace
    }
  }
}

// Intern full states and reuse native simultaneous transitions across masks.
// Identical displayed values alone never merge different physical futures.
export function instrument(play,{limit=250000}={}){
  const {rules:{initial,actions,next,see,win,lose},locations}=play
  const names=Object.keys(initial),places=Object.keys(locations)
  assert.ok(places.length && places.length<=8)
  const cache=new Map()
  function intern(state,t){
    const id=JSON.stringify([t,...names.map(k=>state[k])])
    if(!cache.has(id))cache.set(id,{id:cache.size,state,t,edges:new Map()})
    return cache.get(id)
  }
  const start=places.map(at=>intern({...initial,...locations[at]},0))
  let transitions=0
  function move(node,key){
    if(!node.edges.has(key)){
      const turn=node.t+1
      const s=step({...node.state,turn,action:actions.indexOf(key)},next)
      const {victory,defeat}=step({...s,victory:false,defeat:false},{victory:win,defeat:lose})
      assert.ok(!(victory && defeat))
      node.edges.set(key,victory?null:defeat||turn===budget?false:intern(s,turn))
      transitions++
    }
    return node.edges.get(key)
  }
  let searches=0,expanded=0,peak=0
  function solve({mode='history',fields=see,keys=actions,resume={}}={}){
    assert.ok(['fixed','opening','history'].includes(mode)||Number.isInteger(mode)&&mode>0&&mode<=budget)
    assert.ok(fields.every(k=>see.includes(k)) && [...keys].every(k=>actions.includes(k)))
    const prefixes=places.map(at=>resume[at]??'')
    const offset=prefixes[0].length
    assert.ok(prefixes.every(p=>p.length===offset && [...p].every(k=>actions.includes(k))))
    const rows=start.map((node,i)=>{
      const past=[]
      for(const key of prefixes[i]){
        past.push(view(node.state,fields))
        node=move(node,key)
        assert.ok(node,'Can only resume a live trial')
      }
      return {node,past:mode==='history'?past:Number.isInteger(mode)&&mode>1?past.slice(1-mode):[]}
    })
    assert.ok(!offset||mode!=='opening')
    const memo=new Map()
    let count=0
    searches++
    // The list carries live worlds only. Returned suffixes are aligned to
    // this list, even if some worlds win before the others.
    function search(rows){
      const t=rows[0].node.t
      const id=JSON.stringify(rows.map(r=>[r.node.id,r.past]))
      if(memo.has(id))return memo.get(id)
      if(++count>limit)throw Error('State cap reached. Verdict unknown.')
      const result=choose(rows,t)
      memo.set(id,result)
      return result
    }
    function choose(rows,t){
      // If a single world is unwinnable with its own private controller,
      // no shared controller can rescue that branch. Reuse the solo proof.
      if(rows.length>1 && rows.some(r=>!search([{node:r.node,past:[]}])))return null
      const observed=rows.map(({node,past},i)=>({node,i,
        seen:mode==='fixed'||mode==='opening'&&t>0?[]:[...past,view(node.state,fields)]}))
      const bins=group(observed,r=>JSON.stringify(r.seen))
      // Opening and full-history classes can never rejoin. Solve these
      // independently. A window can forget a distinction, so its groups
      // must instead commit jointly to one move per observation each turn.
      if(bins.length>1 && (mode==='history'||mode==='opening')){
        const answer=[]
        for(const bin of bins){
          const part=search(bin.map(r=>rows[r.i]))
          if(!part)return null
          bin.forEach((r,j)=>{answer[r.i]=part[j]})
        }
        return answer
      }
      const after=[],selected=[]
      function assign(n){
        if(n===bins.length){
          const live=after.filter(Boolean)
          const tail=live.length?search(live):[]
          if(!tail)return null
          let k=0
          return selected.map((a,i)=>a+(after[i]?tail[k++]:''))
        }
        options: for(const a of keys){
          for(const {node,i,seen} of bins[n]){
            const dest=move(node,a)
            if(dest===false)continue options
            const past=Number.isInteger(mode)&&mode>1?seen.slice(1-mode):[]
            after[i]=dest?{node:dest,past}:null
            selected[i]=a
          }
          const result=assign(n+1)
          if(result)return result
        }
        return null
      }
      return assign(0)
    }
    const plan=search(rows)
    expanded+=count
    peak=Math.max(peak,count)
    if(!plan)return null
    const tapes=Object.fromEntries(places.map((at,i)=>[at,prefixes[i]+plan[i]]))
    verify(play,tapes,{mode,fields,keys,resume})
    return tapes
  }
  return {solve,metrics:()=>({searches,expanded,peak,states:cache.size,transitions})}
}
