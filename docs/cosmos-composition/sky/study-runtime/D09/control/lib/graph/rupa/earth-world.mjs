// Headless owner. Only declared physical revisions enter this boundary.
import {mount,step} from './surface-retention.mjs'
const check=(ok,reason)=>{if(!ok)throw Error(reason)}
const vector=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite)
const text=x=>typeof x==='string'&&x.length>0
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const shape=p=>[p.u,p.v,p.outward,p.role,p.materialRef,p.corners.length]
function validate(m){
 check(m?.schema==='sky.physical/1'&&text(m.physicalRevision)&&m.frame?.units==='m'&&same(m.frame.axes,['east','up','south'])&&same(m.frame.gravity,[0,-1,0]),'FRAME')
 const keys=new Map(),ids=new Set()
 for(const p of m.patches){
  check(text(p.id)&&text(p.stateKey)&&!keys.has(p.stateKey)&&!ids.has(p.id),'DUPLICATE')
  ids.add(p.id);keys.set(p.stateKey,p)
  check(['receiver','occluder'].includes(p.role)&&text(p.materialRef),'ROLE')
  check([p.origin,p.u,p.v,p.outward,...p.corners].every(vector)&&Math.abs(Math.hypot(...p.outward)-1)<1e-5,'VECTOR')
  check(p.corners.length===4||p.corners.length===3&&p.role==='occluder','SHAPE')
  const corners=p.corners.length===4?[[0,0],[1,0],[1,1],[0,1]]:[[0,0],[1,0],[0,1]]
  check(corners.every(([a,b],j)=>p.origin.every((v,k)=>Math.abs(v+a*p.u[k]+b*p.v[k]-p.corners[j][k])<1e-6)),'CORNERS')
 }
 return keys
}
export function createEarth({models,initial,inventory}){
 const library=new Map()
 for(const model of structuredClone(models)){
  const keys=validate(model)
  check(!library.has(model.physicalRevision),'DUPLICATE_REVISION')
  library.set(model.physicalRevision,{model,keys})
 }
 const lookup=id=>{check(library.has(id),'REVISION');return library.get(id)}
 const first=lookup(initial)
 let state={active:first,stores:mount(first.model.patches),dormant:new Map(),retired:new Set(),tick:0}
 // Optional off-site preparation. Only absent keys can be seeded.
 if(inventory){
  const base=lookup(inventory.revision),seed=mount(base.model.patches)
  check(Number.isSafeInteger(inventory.ticks)&&inventory.ticks>=0,'TICKS')
  for(let i=0;i<inventory.ticks;i++)step(seed)
  for(const [key,p] of base.keys)if(!first.keys.has(key))state.dormant.set(key,{p,s:seed.get(key)})
 }
 function transition(old,{revision,detach=[]}){
  const active=lookup(revision),dormant=new Map(old.dormant),retired=new Set(old.retired)
  check(Array.isArray(detach)&&new Set(detach).size===detach.length&&detach.every(k=>old.active.keys.has(k)&&!active.keys.has(k)),'DETACH')
  const keep=new Set(detach),prev=new Map(old.stores)
  for(const [key,p] of old.active.keys)if(!active.keys.has(key)){
   if(keep.has(key))dormant.set(key,{p,s:prev.get(key)})
   else retired.add(key)
  }
  for(const [key,p] of active.keys){
   check(!retired.has(key),'RETIRED_KEY')
   const saved=dormant.get(key),prior=old.active.keys.get(key)??saved?.p
   if(prior)check(same(shape(prior),shape(p)),'REMAP_REQUIRED')
   if(saved?.s)prev.set(key,saved.s)
   dormant.delete(key)
  }
  return {active,stores:mount(active.model.patches,prev),dormant,retired,tick:old.tick}
 }
 function apply(actions){
  check(Array.isArray(actions)&&actions.length,'EMPTY')
  let next=state
  for(const a of actions){
   check(a&&text(a.revision)&&Object.keys(a).every(k=>['revision','detach'].includes(k)),'ACTION')
   next=transition(next,a)
  }
  state=next
 }
 function advance(ticks){
  check(Number.isSafeInteger(ticks)&&ticks>0&&ticks<=120,'TICKS')
  for(let i=0;i<ticks;i++)step(state.stores)
  state.tick+=ticks
 }
 function sample({stateKey,u,v}){
  const s=state.stores.get(stateKey)
  check(s&&[u,v].every(x=>Number.isFinite(x)&&x>=0&&x<=1),'ADDRESS')
  const i=Math.min(s.w-1,Math.floor(u*s.w))+s.w*Math.min(s.h-1,Math.floor(v*s.h))
  return {mm:s.store.held[i]*1000,access:s.access[i],tick:state.tick,physicalRevision:state.active.model.physicalRevision}
 }
 // A detached copy for depiction, never an authority to mutate the world.
 function snapshot(){
  return structuredClone({physicalRevision:state.active.model.physicalRevision,tick:state.tick,
   surfaces:Array.from(state.stores,([stateKey,{p,w,h,access,store}])=>({stateKey,p,w,h,access,held:store.held})),
   dormant:[...state.dormant.keys()].sort(),retired:[...state.retired].sort()})
 }
 return {apply,advance,sample,snapshot}
}
