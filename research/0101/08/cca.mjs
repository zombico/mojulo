// A finite deterministic game. Two actions, one beat each, no rendering.
// Within each (beat, location) cell, keep the least distinct continuations
// necessary to reproduce every ordered action sequence and ending.
import {budget} from '../07/recover.mjs'

import {discern} from './discern.mjs'

export function compact(world){
  const {actions,initial,facts,next}=world
  const histories=new Map()
  const rows=[],seen=new Map(),cells=new Map(),labels=['open','won','broken','overheat','timeout']
  function visit(s,path){
    const xy=s.tick+'/'+s.x,key=JSON.stringify(s)
    if(seen.has(key))return seen.get(key)
    if(s.tick>budget||s.tick!==path.length||!labels.includes(s.status))throw Error('Out of domain')
    if(!cells.has(xy))cells.set(xy,new Map())
    const cell=cells.get(xy)
    const edges=s.status==='open'?actions.map((letter,i)=>visit(next(s,!!i),path+letter)):[]
    const signature=[s.status,...edges].join(':')
    if(!cell.has(signature)){
      if(rows.length>=65535)throw Error('State ceiling')
      cell.set(signature,rows.length)
      rows.push({edges,status:s.status,xy})
    }
    const id=cell.get(signature)
    if(s.status==='open'){
      if(!histories.has(xy))histories.set(xy,[])
      histories.get(xy).push({xy,path,facts:facts(s),id})
    }
    seen.set(key,id)
    return id
  }
  const root=visit(initial,'')
  // Postorder numbering lets us solve the stored graph in one pass.
  const links=new Uint16Array(2*rows.length),ending=new Uint8Array(rows.length)
  const choices=new Uint8Array(rows.length)
  rows.forEach(({edges,status},i)=>{
    ending[i]=labels.indexOf(status)
    edges.forEach((child,a)=>{
      if(child>=i)throw Error('Invalid order')
      links[2*i+a]=child
      if(ending[child]===1||choices[child])choices[i]|=1<<a
    })
  })
  const outcome=id=>labels[ending[id]]
  const step=(id,a)=>ending[id]?id:links[2*id+Number(a)]
  const moves=id=>actions.filter((_,a)=>choices[id]&(1<<a)).join('')
  const cellsOpen=[...cells.values()].map(cell=>[...cell.values()].filter(i=>!ending[i])).filter(x=>x.length)
  const disagree=cellsOpen.filter(ids=>new Set(ids.map(moves)).size>1)
  const mixed=disagree.filter(ids=>ids.some(id=>!choices[id]))
  let witness='',k=root
  while(choices[k]){
    const i=choices[k]&1?0:1
    witness+=actions[i]
    k=step(k,i)
  }
  const open=[...histories.values()]
  for(const group of open)for(const row of group)row.moves=moves(row.id)
  const decisions=open.length?discern(open,r=>r.moves):null
  const futures=open.length?discern(open,r=>r.id):null
  const stats={decisions,futures,operations:world.operations,states:seen.size,cells:cells.size,continuations:rows.length,
    bytes:links.byteLength+ending.byteLength+choices.byteLength,
    cellsWithDifferentMoves:disagree.length,cellsWithDifferentWinnability:mixed.length,
    firstMoves:moves(root),winnable:outcome(k)==='won',example:outcome(k)==='won'?witness:null}
  return {stats,root,step,moves,outcome}
}
