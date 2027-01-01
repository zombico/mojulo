// Use recorded wins to find decision points. If the players made different
// choices on different readings, try one common input in both worlds.
// Test recovery from that exact pair of histories, retaining the game clock.
import {isDeepStrictEqual as equal} from 'node:util'
import {trial} from '../12-rails/probe.mjs'
import {instrument} from './witness.mjs'

export function recovery(play){
  const {see,actions}=play.rules
  const wins=play.trials.map(t=>trial(play,t.at,t.keys)).filter(r=>r.outcome==='win')
  const collisions=new Map()
  for(const [i,a] of wins.entries())for(const b of wins.slice(i+1)){
    if(a.at===b.at)continue
    for(let t=0;t<Math.min(a.turn,b.turn);t++){
      if(a.keys[t]===b.keys[t] || equal(a.trace[t],b.trace[t]))continue
      for(const k of actions){
        if(a.keys[t]===k||b.keys[t]===k)continue
        const routes=[a,b].map(r=>trial(play,r.at,r.keys.slice(0,t)+k))
        if(!routes.every(r=>r.outcome==='open')||!equal(routes[0].trace.at(-1),routes[1].trace.at(-1)))continue
        const resume=Object.fromEntries(routes.map(r=>[r.at,r.keys]).sort())
        collisions.set(JSON.stringify(resume),resume)
      }
    }
  }
  let immediate=0,impossible=0
  const recall=[],cost={searches:0,expanded:0,peak:0,states:0,transitions:0}
  for(const resume of collisions.values()){
    const at=Object.keys(resume),offset=resume[at[0]].length
    const locations=Object.fromEntries(at.map(k=>[k,play.locations[k]]))
    const {solve,metrics}=instrument({...play,locations})
    if(solve({mode:1,resume}))immediate++
    else if(!solve({resume}))impossible++
    else {
      let window=2
      while(!solve({mode:window,resume}))window++
      const cues=see.filter(k=>solve({mode:window,resume,fields:[k]}))
      const tapes=solve({mode:window,resume,fields:cues.length?[cues[0]]:see})
      const required=[...actions].filter(k=>!solve({resume,keys:actions.replace(k,'')})).join('')
      recall.push({resume,window,cues,required,tapes,remaining:24-offset})
    }
    const m=metrics()
    for(const key in cost)cost[key]=key==='peak'?Math.max(cost[key],m[key]):cost[key]+m[key]
  }
  return {pairs:collisions.size,immediate,impossible,recall,cost}
}
