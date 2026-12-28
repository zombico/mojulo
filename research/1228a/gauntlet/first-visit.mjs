// Iris only. Ask whether watching the first event costs the player a later choice.
// Keep the patrol, both deadlines, walkable cells and initial world time fixed.
import assert from 'node:assert/strict'
import {compare,compose} from './resonance.mjs'

export function firstVisit(g){
 const seed=g.start()
 const play=(start,letters)=>[...letters].reduce((s,a)=>g.step(s,a),start)
 const at=(start,n)=>play(start,'W'.repeat(n))
 const rows=[]
 for(let offset=0;offset<=2;offset++){
  const spot=play(seed,'U'.repeat(offset))
  assert.equal(spot.y,seed.y-offset)
  const start={...seed,y:spot.y}
  // First beat. Reach the same tile on turn 3 by landing and by waiting.
  function probe(waits){
   let q=[[at(start,waits),'W'.repeat(waits)]]
   const witnesses=new Map()
   for(const [s,p] of q){
    for(const a of 'WULRDX'){
     const b=g.step(s,a),route=p+a
     if(b.t<3){q.push([b,route]);continue}
     const side=Math.sign(b.x-6)
     if(b.y!==3||!side||!':='.includes(g.view(start).map[b.y][b.x]))continue
     const key=[b.x,b.y,b.b,b.g].join(',')
     if(!witnesses.has(key))witnesses.set(key,{side,tile:[b.x,b.y]})
     const pair=witnesses.get(key)
     const kind=a==='W'?'wait':(b.x!==s.x||b.y!==s.y)?'arrive':null
     if(kind)pair[kind]??={route,outcome:b.f===side?'side':b.f===0?'straight':'other'}
    }
   }
   return [-1,1].map(side=>{
    const pair=[...witnesses.values()].find(w=>w.side===side&&w.arrive&&w.wait)
    const outcome=compare(['side','straight'],[pair?.arrive,pair?.wait])
    return {side,outcome,pair}
   })
  }
  // After the silent first walk the stand is left at the hut on turn 6.
  // Search complete serialized states, including messages, with no authored route.
  function recover(waits){
   const root=at(start,waits)
   assert.equal(root.b,0)
   const seen=new Set(),wins={},q=[[root,'W'.repeat(waits)]]
   for(const [s,p] of q){
    const key=JSON.stringify(s)
    if(seen.has(key))continue
    seen.add(key)
    for(const a of 'WXLURD'){
     const b=g.step(s,a),path=p+a
     if(!b.end){q.push([b,path]);continue}
     if(b.end!=='win'||wins[b.u])continue
     assert.equal(b.b,b.u)
     const control=path.replaceAll('X','W'),unmoved=play(start,control)
     assert.equal(unmoved.end,'loss');assert.equal(unmoved.u,b.u)
     assert.deepEqual(play(start,path),b)
     wins[b.u]={path,control}
    }
   }
   return {waits,turnsAfterDrop:waits-6,states:seen.size,wins}
  }
  const timing=[]
  for(let waits=6;waits<20;waits++){
   const r=recover(waits)
   timing.push(r)
   if(!Object.keys(r.wins).length)break
  }
  const first=[0,1,2].map(probe)
  const sides=first.map(c=>c.filter(w=>w.outcome==='supported').length)
  const rescue=timing.filter(row=>Object.keys(row.wins).length===2).at(-1)
  rows.push({x:start.x,y:start.y,sides,first,timing,lastRescue:rescue?.turnsAfterDrop??null})
 }
 assert.deepEqual(rows.map(r=>[r.sides,r.lastRescue]),[[[0,0,0],2],[[2,0,0],1],[[2,2,0],0]])
 const seeds=rows.map(({x,y})=>({rule:'landing',x,y}))
 function ask(firstWait,afterDrop){
  const brief={ask:'Allow comparison on both roads and rescue to either destination.',
   firstWait,afterDrop,want:['both','both']}
  return compose(brief,seeds,seed=>{
   const row=rows.find(r=>r.y===seed.y)
   const observed=[row.sides[firstWait]===2,row.lastRescue>=afterDrop]
   return {invariant:true,runs:observed.map(ok=>({outcome:ok?'both':'neither'}))}
  })
 }
 const decisions=[ask(0,1),ask(1,0),ask(1,1)]
 assert.deepEqual(decisions.map(d=>d.seed?.y??null),[4,3,null])
 assert.equal(decisions.at(-1).status,'unmet')
 return {rows,decisions}
}
