import {guideRoute,takeStep} from '../guidance.mjs'
import {objectDraft,measureObject} from '../object.mjs'
import {findTake,performancePlayer,order2D} from '../performance.mjs'
import {manifestHarbour} from '../shrine.mjs'
import {verifyPortable,portableDigest,validateRecipes} from '../recipes.mjs'
import {actionNames} from '../../control/lib/world/catalogue.mjs'
import {perspective} from '../attention.mjs'
import {initialBody} from '../stand.mjs'
import {zawarudo,counters} from '../time.mjs'
import {bifrost} from '../bifrost.mjs'
import {primeWorld,constitute,validateEdit} from '../constitution.mjs'
import {executeTurn,validateCommand} from '../turn.mjs'
import {validateRiver,change,rules} from '../river-rules.mjs'
import {machine} from '../../docs/pcb-04/engine.mjs'
import {initialBell,bellService,bellMesh} from './bell.mjs'
import {stageView} from '../render/stage.mjs'
import {projectView,resolveView} from '../render/view.mjs'
import {scene} from '../scene.mjs'
import {pixels} from '../pixels.mjs'
import harbour from '../harbour.json' with {type:'json'}
export {harbour,primeWorld,constitute}

import {format,has,validate,publicCheckpoint} from '../checkpoint.mjs'
const prefix=format+':'
const accounts=()=>({Bea:null,Ren:null})
function river(s,cmd){
  if(cmd.op==='read')return s.desk
  try{
    validateRiver(cmd)
    const {accounts:prior,...desk}=s.desk
    const next=change({...desk,linked:true,request:'W',flowSince:0},cmd)
    const {rev,keeper,water,pending}=next
    const reports=cmd.op==='turn'?accounts():prior
    if(cmd.op==='report')reports[cmd.who]=cmd.value
    if(machine(rules)({...next,...reports}).answers.note.length>48)throw Error()
    return s.desk={rev,keeper,water,pending,accounts:reports}
  }catch{throw Error('RIVER rejected command')}
}
export function listWorlds(){
  return Array.from({length:localStorage.length},(_,i)=>localStorage.key(i))
    .filter(k=>k?.startsWith(prefix)).map(k=>k.slice(prefix.length)).sort()
}
async function session(ref,initial,store=localStorage,locks=navigator.locks){
  if(!/^[a-z][a-z0-9-]{0,39}$/.test(ref))throw Error('Choose a lowercase save name starting with a letter')
  if(!locks)throw Error('Use localhost or HTTPS with Web Locks')
  const stage={}
  const key=prefix+ref, projection=bifrost()
  let seen,result
  function run(c,seed){
    validateCommand(c)
    return locks.request(key,async()=>{
      const raw=store.getItem(key)
      if(seed&&raw!==null)throw Error('Save already exists')
      if(!seed&&raw===null)throw Error('Missing save')
      if(c.op!=='look'&&raw!==seen)throw Error('Stale view. Reload before continuing.')
      const data=seed??JSON.parse(raw)
      validate(data)
      await verifyPortable(data.definition)
      if(data.bell&&data.bell.screen!==initialBell().screen)throw Error('Invalid Bellwater screen')
      const s={...data,revision:JSON.stringify(data.definition),b:!!data.bell,r:!!data.desk,
        program:data.bell?.reviews?{runs:data.guidedSteps}:null}
      if(c.op==='edit'){
        validateEdit(s,c.definition)
        await verifyPortable(c.definition)
        const stages=globalThis.mojuloFile?.stages
        for(const [region,pin] of Object.entries(c.definition.recipes??{})){
          if(stages&&pin.kind==='stage'&&!stages[pin.digest]?.choices?.[region])
            throw Error('Unprepared stage. Export this recipe from the authoring runtime first.')
        }
        const revision=JSON.stringify(c.definition)
        if(revision!==s.revision){
          s.definition=c.definition
          s.revision=revision
          s.authorRevision++
        }
      }
      result=projection.run(project=>{
        const out=executeTurn(s,c,k=>k,project,(_,cmd)=>bellService(s,cmd),(_,cmd)=>river(s,cmd))
        const next=JSON.stringify(publicCheckpoint(s))
        const write=seed||c.op!=='look'&&!(['spin','split','attend'].includes(c.op)&&s.tick===c.tick)
        if(write)store.setItem(key,next)
        seen=write?next:raw
        return out
      })
      return structuredClone(result.state)
    })
  }
  await run({op:'look'},initial)
  return {
    get current(){return structuredClone(result.state)},
    object(region){return measureObject(result.definition,region)},
    async reviseObject(region,change){
      const d=objectDraft(result.definition,region,change)
      const pin=d.recipes[region]
      pin.digest=await portableDigest(pin.manifest)
      if(pin.object)pin.objectDigest=await portableDigest(pin.object)
      else delete pin.objectDigest
      return this.edit(d)
    },
    performance(id,frame){return performancePlayer(findTake(result.state.character,id))(frame)},
    order2D(id){return order2D(structuredClone(findTake(result.state.character,id)))},
    perspective(who){return perspective(result.state,who)},
    preview(actions){return zawarudo(result.definition,result.state,actions)},
    get constitution(){return structuredClone(result.definition)},
    get revision(){return result.revision},
    get propagation(){return structuredClone(result.trace)},
    checkpoint(){return JSON.parse(seen)},
    look:()=>run({op:'look'}),
    guide(region,options){
      if(store.getItem(key)!==seen)throw Error('Stale view. Reload before continuing.')
      return guideRoute(this.checkpoint(),region,options)
    },
    step(region,note,reserve){return takeStep(this,region,note,reserve)},
    async act(action){
      if(!actionNames.includes(action?.op))throw Error('Invalid action')
      return run({tick:result.state.tick,...structuredClone(action),expectedRevision:result.revision})
    },
    async character(change){
      return run({op:'character',change:structuredClone(change),tick:result.state.tick,expectedRevision:result.revision})
    },
    async edit(input){
      return run({op:'edit',definition:await materialize(input),tick:result.state.tick,expectedRevision:result.revision})
    },
    async render(options){
      const state=structuredClone(result.state)
      const recipe=state.context.recipe
      if(recipe?.kind==='stage'&&options?.mode!=='map'&&globalThis.mojuloFile?.stages){
        return stageView(state,result.revision,options??{},globalThis.mojuloFile.stages[recipe.digest],stage)
      }
      stage.key=null
      if(options?.format==='view')return resolveView(state,result.revision,options)
      const project=typeof options?.project==='function'?options.project:null
      const projection=projectView(state,result.revision,options,project)
      if(projection.frame)return projection
      const {world,view}=projection
      const overview=async()=>pixels(await scene(world,view,bellMesh),view.angle)
      if(world.crossing&&options?.deferCrossing)return {world,view,overview}
      return {world,view,...await overview()}
    }
  }
}
export const openWorld=ref=>session(ref)
export const restoreWorld=(ref,input)=>session(ref,structuredClone(input))
async function materialize(input){
  const d=constitute(input)
  if(d.shrine){
    const {ref,manifest}=manifestHarbour(d)
    d.recipes={...d.recipes,[d.shrine.at]:{ref,kind:manifest.kind,digest:await portableDigest(manifest),manifest}}
    validateRecipes(d)
  }
  return d
}
export async function createWorld(ref,input=primeWorld()){
  const d=await materialize(input)
  return session(ref,{format,...(d.embodiment?{physical:initialBody(d)}:{}),...(d.cosmos?{work:[]}:{}),...(d.inquiries?{memory:[]}:{}),...(d.time?{clocks:counters(d)}:{}),definition:d,authorRevision:0,tick:0,at:d.inhabitants[d.resident].at,
    who:has(d,'bellwater')?crypto.randomUUID().replaceAll('-','').slice(0,16):d.resident,
    learned:[],walk:['slip'],guidedSteps:0,bell:has(d,'bellwater')?initialBell():null,
    desk:has(d,'river')?{rev:0,keeper:'E',water:'E',pending:null,accounts:accounts()}:null})
}

// File URLs have browser-specific storage policies. Keep play available even
// when writes are denied and make the portable save path explicit in the UI.
export async function openFile({id,checkpoint}){
  let store,locks
  try{
    locks=navigator.locks
    if(!locks)throw Error()
    store=localStorage
    const probe=prefix+id+':probe'
    store.setItem(probe,'1')
    store.removeItem(probe)
  }catch{
    let value=null
    const memory={getItem:()=>value,setItem:(_,next)=>{value=next}}
    const single={request:(_,fn)=>fn()}
    return {world:await session(id,checkpoint,memory,single),persistent:false}
  }
  const world=await locks.request('open:'+id,()=>session(id,
    store.getItem(prefix+id)===null?checkpoint:undefined,store,locks))
  return {world,persistent:true}
}
