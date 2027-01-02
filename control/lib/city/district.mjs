import {createStreets,walkRoute} from './streets.mjs'
import {createOccupations} from './occupations.mjs'

// The site owns the physical plan. Occupation factories own any private records.
export function makeDistrict(spec,definitions=[]){
 const {columns,rows,tile,gate,tiles,id}=spec
 const W=columns*tile/2,H=rows*tile/2
 const grid=createStreets({columns,rows,tile,gate,x:-W+tile/2,z:H-tile/2,road:'r',empty:'.'})
 const registry=createOccupations(definitions),format=id+'/district/1'
 const valid=(ok,msg)=>{if(!ok)throw Error(msg)}
 const where=(x,z)=>Math.abs(x)>=W||Math.abs(z)>=H?-1:Math.floor((x+W)/tile)+columns*Math.floor((H-z)/tile)
 function inspect(plan){
  valid(typeof plan==='string'&&plan.length===grid.size&&[...plan].every(k=>Object.hasOwn(tiles,k)),'Unknown parcel type')
  valid(plan[gate]==='r','Keep the landing connected.')
  const check=grid.scan(plan)
  valid(!check.isolated.length,'Join that street to the landing first.')
  valid(!check.unserved.length,'Every building and park needs a street beside it.')
  return check
 }
 function clear(plan,x,z,r=.32){
  if(!(Math.abs(x)<W-r&&Math.abs(z)<H-r))return false
  const ix=where(x,z)
  if(spec.obstructed?.(plan[ix],ix,grid.cell(ix),x,z,r))return false
  for(const i of [ix,...grid.sides(ix)]){
   const half=tiles[plan[i]]?.half
   if(half){const c=grid.cell(i);if(Math.abs(c.x-x)<half+r&&Math.abs(c.z-z)<half+r)return false}
  }
  return true
 }
 function open(record){
  valid(record?.format===format,'This file belongs to another district.')
  let {plan,seed,person,destination,dusk}=record
  valid(Number.isSafeInteger(seed)&&seed>0&&seed<2147483648&&typeof dusk==='boolean','Invalid district settings.')
  let survey=inspect(plan)
  valid(person&&[person.x,person.z,person.yaw,person.pitch].every(Number.isFinite)&&Math.abs(person.pitch)<=1.3&&clear(plan,person.x,person.z),'Invalid walking position.')
  let walker={x:person.x,z:person.z,yaw:person.yaw,pitch:person.pitch}
  let jobs=registry.restore(record.jobs),undo=[],redo=[],path=[]
  function route(to){
    valid(Number.isInteger(to)&&to>=0&&to<grid.size,'Choose a parcel.')
    const aim=grid.cell(survey.access[to]??to)
    const way=walkRoute(walker,aim,{open:(x,z,r)=>clear(plan,x,z,r),goal:.8,radius:.32,midRadius:.32,limit:18000})
    valid(way,'No clear footpath to this point.')
    return way
  }
  function stop(){destination=null;path=[]}
  function go(to){path=route(to);destination=path.length?to:null}
  if(destination!==null)go(destination)
  function apply(next){
    const scanned=inspect(next)
    valid(clear(next,walker.x,walker.z),'Move away before building here.')
    plan=next;survey=scanned;stop()
  }
  function edit(i,key){
    valid(Number.isInteger(i)&&i>=0&&i<grid.size&&Object.hasOwn(tiles,key),'Choose a parcel.')
    if(plan[i]===key)return false
    const old=plan
    apply(plan.slice(0,i)+key+plan.slice(i+1))
    undo.push(old);redo=[];return true
  }
  function back(reverse=false){
    const [from,to]=reverse?[redo,undo]:[undo,redo]
    valid(from.length,reverse?'Nothing to redo.':'Nothing to undo.')
    const old=plan;apply(from.at(-1));from.pop();to.push(old)
  }
  function step(dx,dz){
    const n=Math.ceil(Math.hypot(dx,dz)/.2)
    for(let k=0;k<n;k++){
      if(clear(plan,walker.x+dx/n,walker.z))walker.x+=dx/n
      if(clear(plan,walker.x,walker.z+dz/n))walker.z+=dz/n
    }
  }
  function tick(dt){
    let distance=dt*6
    while(path.length&&distance>0){
      const p=path[0],dx=p.x-walker.x,dz=p.z-walker.z,d=Math.hypot(dx,dz)
      const f=Math.min(1,distance/(d||1))
      if(d>.001)walker.yaw=Math.atan2(-dx,-dz)
      if(!clear(plan,walker.x+dx*f,walker.z+dz*f)){stop();return}
      walker.x+=dx*f;walker.z+=dz*f;distance-=d
      if(d<=.0001||f===1)path.shift()
    }
    if(!path.length)stop()
  }
  return {walker,jobs,seed,edit,back,stop,go,tick,move(dx,dz){stop();step(dx,dz)},
    get plan(){return plan},get survey(){return survey},get path(){return path},get destination(){return destination},
    get dusk(){return dusk},toggle(){dusk=!dusk},
    save(){return {format,plan,seed,person:{...walker},destination,dusk,jobs:registry.capture(jobs)}}}
 }
 function spawn(seed=1,blank=false){
  const plan=blank?'.'.repeat(gate)+'r'+'.'.repeat(grid.size-gate-1):spec.generate(seed)
  const person={...grid.cell(gate),yaw:0,pitch:0}
  return open({format,plan,seed,person,destination:null,dusk:false,jobs:registry.capture(registry.fresh())})
 }
 return {spawn,open,grid,where,W,H,format,roles:registry.ids}
}
