// An opt-in comparison on private copies of the same turn. Inputs name a
// binding. Neither world definitions nor evidence come from the caller.
import {mkdtempSync,rmSync,cpSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {saveDirectory,studioRoot} from '../world/named.mjs'
import {digest} from './inherit.mjs'
import {planRefresh} from './refresh.mjs'
import {loadRuntime} from './runtime.mjs'
import {manual} from './manual.mjs'

const select=s=>({at:s.at,who:s.who,tick:s.tick,gas:s.gas,position:s.context.space?.position,
  picked:s.context.collection?.picked,unlocked:s.context.collection?.unlocked})
const read=d=>d.recipes.Trail.manifest.inheritance
const ms=start=>Math.round((performance.now()-start)*100)/100

function land(world,[x,y],id){
  try{
    const s=world.act({op:'move',x,y})
    return {collected:s.context.collection.picked.includes(id),unlocked:s.context.collection.unlocked}
  }catch{return {unverified:'Landing unavailable'}}
}

// Pick points from the two real landing discs. A radius change can affect
// play even if a marker does not change a single colour.
function targets(a,b,position){
  const [x,y]=a.at,[u,v]=b.at
  if(x!==u||y!==v){
    // A move to one's exact position is illegal. Sample just inside the
    // same disc on the side opposite the other centre.
    const d=Math.hypot(x-u,y-v)
    function point(p,q){
      const [i,j]=p.at
      if(position[0]!==i||position[1]!==j)return [i,j]
      const step=Math.min(.1,p.radius/2)/d
      return [i+(i-q.at[0])*step,j+(j-q.at[1])*step]
    }
    return [point(a,b),point(b,a)]
  }
  const r=(a.radius+b.radius)/2
  return a.radius===b.radius?[[x,y]]:[[x-r,y],[x+r,y],[x,y-r],[x,y+r]]
}

export async function witness({ref,recipeRef,digest:expected},lookup){
  const started=performance.now()
  const {root,api,info}=await loadRuntime()
  if(!info.available)throw Error(info.error)
  const load=file=>import(pathToFileURL(join(root,'world',file+'.mjs')))
  const {snapshot}=await load('snapshot')
  const {witnessViews}=await load('render/witness')
  const tmp=mkdtempSync(join(tmpdir(),'mojulo-witness-'))
  try{
    const original=join(tmp,'original'),edited=join(tmp,'edited')
    await snapshot(saveDirectory(studioRoot(),ref),original)
    const old=api.openWorld(original),state=old.current,definition=old.constitution
    const {tick}=state,revision=old.revision
    if(!state.context.collection||state.at!=='Trail'||definition.recipes.Trail.ref!==recipeRef)
      throw Error('Witness requires the active inherited collection and its studio source.')
    const row=await lookup(recipeRef)
    const plan=await planRefresh({ref,tick,revision,state,definition},row)
    const {review}=plan
    if(!plan.definition||review.slotsMoved?.length!==1)
      throw Error('Preview one pending pickup change before adoption.')
    const id=review.slotsMoved[0],pin=read(definition)
    const a=pin.pickups[id-1],b=read(plan.definition).pickups[id-1]
    const stamp=digest([info.version,ref,tick,revision,definition,state,review.digest])
    if(expected!==undefined&&expected!==stamp)throw Error('Stale evidence. Observe the current binding again.')
    const cost={openAndPlanMs:ms(started)}
    const discoverAt=performance.now()
    const guide=await manual(row,{ref,recipeRef,change:{required:pin.required}})
    const {memory,compilations}=guide.manual
    Object.assign(cost,{manualMs:ms(discoverAt),probes:compilations??null})
    const applyAt=performance.now()
    cpSync(original,edited,{recursive:true})
    const copy=api.openWorld(edited)
    copy.edit(plan.definition)
    const next=copy.current
    if(digest(select(state))!==digest(select(next)))throw Error('Progress diverged')
    const probes=[]
    for(const xy of targets(a,b,state.context.space.position)){
      const trial=dir=>{
        const folder=join(tmp,'trial')
        try{
          cpSync(dir,folder,{recursive:true})
          return land(api.openWorld(folder),xy,id)
        }finally{rmSync(folder,{recursive:true,force:true})}
      }
      probes.push({xy,before:trial(original),after:trial(edited)})
    }
    cost.rehearsalMs=ms(applyAt)
    cost.trialActions=2*probes.length
    const renderAt=performance.now()
    const {images,screen,prepareMs}=witnessViews(state,next,recipeRef,id,a,b)
    Object.assign(cost,{renderAndVerifyMs:ms(renderAt),materialSetupMs:prepareMs,frames:6,pixelsPerFrame:screen.width*screen.height,
      returnedPngBytes:images.reduce((n,b)=>n+b.length,0),elapsedMs:ms(started)})
    const observed=probes.some(p=>!p.before.unverified&&!p.after.unverified&&p.before.collected!==p.after.collected)
    const evidence={stamp,scope:'Preview on copies. No game turn spent. CPU RGB. Images in order: down before and after, inspection before and after.',
      ref,recipeRef,tick,revision,digest:review.digest,proposedState:digest(next),id,
      before:a,after:b,preserved:select(next),landingDifferenceObserved:observed,probes,
      dependencies:{manual:guide.manual.status,memory:memory??null,
        effects:guide.fields.filter(f=>memory?.changed?.includes(f.path)).map(({path,effects})=>({path,effects})),
        gateIndexReused:copy.propagation?.reusedGateIndex??false},
      cost,screen}
    return {content:[{type:'text',text:JSON.stringify(evidence)},...images.map(bytes=>({
      type:'image',mimeType:'image/png',data:bytes.toString('base64')}))],_structured:evidence}
  }finally{rmSync(tmp,{recursive:true,force:true})}
}
