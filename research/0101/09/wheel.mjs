// Each turn allows 3 m of travel or an equivalent wait. Evaluate at cell
// boundaries. The 1 m reading gets three synchronous substeps per turn.
import {budget} from '../07/recover.mjs'

export const roles={
  home:[7,1],relic:[16,22],
  patrol:[[10,7],[10,10],[10,13],[10,16],[10,13],[10,10]],
  keeper:[[13,16],[13,19],[16,19],[16,16]],
  watch:[[10,7],[10,10],[10,13],[10,16]]
}
export const idAt=([x,y],cell)=>[Math.floor(x/cell),Math.floor(y/cell),0].join()
export function timing(site,{phase=0,keeper=0,range=9}={}){
  const {cell,index,sees}=site,n=3/cell
  const at=p=>idAt(p,cell)
  const home=at(roles.home),relic=at(roles.relic)
  function circuit(points,offset){
    const track=[]
    for(let i=0;i<points.length;i++){
      const a=points[(offset+i)%points.length],b=points[(offset+i+1)%points.length]
      for(let k=0;k<n;k++)track.push(at(a.map((v,j)=>v+(b[j]-v)*k/n)))
    }
    for(const [i,id] of track.entries()){
      if(!index.adj.get(id)?.some(e=>e.to===track[(i+1)%track.length]))throw Error('Broken circuit')
    }
    return t=>track[t%track.length]
  }
  const guard=circuit(roles.patrol,phase),resident=circuit(roles.keeper,keeper)
  const marked=new Map()
  function seen(t,id){
    const who=guard(t)
    if(!marked.has(who)){
      const a=index.at.get(who)
      const mask=new Set(index.nodes.filter(key=>{
        const b=index.at.get(key)
        return Math.hypot(a[0]-b[0],a[1]-b[1])*cell<=range&&sees(index,a,b)
      }))
      marked.set(who,mask)
    }
    return marked.get(who).has(id)
  }
  const covered=Array.from({length:roles.patrol.length*n},(_,t)=>roles.watch.every(p=>seen(t,at(p)))).every(Boolean)
  function ok(t,a,b){
    return !seen(t,b)&&b!==resident(t)&&![guard,resident].some(f=>a===f(t)&&b===f(t-1))
  }
  return {home,relic,seen,covered,ok,n,guard,resident,limit:n*budget}
}

// Identical time, position and possession imply identical continuations.
// Waiting is legal. A moving body cannot pass through the other body.
export function solve(site,settings={},clock=timing(site,settings)){
  const {index}=site
  const {home,relic,covered,ok,limit,n,seen}=clock
  if(!covered||seen(0,home))return {covered,route:null}
  let layer=new Map([[home,{at:home,held:false,path:[home]}]])
  let reached=null
  for(let tick=1;tick<=limit&&layer.size;tick++){
    const next=new Map()
    for(const {at,held,path} of layer.values()){
      for(const b of [at,...index.adj.get(at).map(e=>e.to)]){
        const picked=held||b===relic,key=b+'/'+Number(picked)
        if(next.has(key)||!ok(tick,at,b))continue
        if(picked&&reached===null)reached=tick
        if(picked&&b===home)return {covered,reached,route:[...path,b],ticks:tick,turns:Math.ceil(tick/n)}
        next.set(key,{at:b,held:picked,path:[...path,b]})
      }
    }
    layer=next
  }
  return {covered,reached,route:null}
}
