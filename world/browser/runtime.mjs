import {bifrost} from '../bifrost.mjs'
import {primeWorld,constitute,validateEdit} from '../constitution.mjs'
import {executeTurn,validateCommand,channel} from '../turn.mjs'
import {validateRiver,change,rules} from '../river-rules.mjs'
import {machine} from '../../docs/pcb-04/engine.mjs'
import {initialBell,bellService,bellMesh} from './bell.mjs'
import {earth} from '../earth.mjs'
import {sky} from '../sky.mjs'
import {scene} from '../scene.mjs'
import {pixels} from '../pixels.mjs'
import harbour from '../harbour.json' with {type:'json'}
export {harbour,primeWorld,constitute}

const format='mojulo-local-1', prefix=format+':'
const has=(d,kind)=>Object.values(d.regions).includes(kind)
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
function validate(data){
  const {definition:d,tick,at,who,learned,walk,authorRevision,guidedSteps,bell,desk}=data
  constitute(d)
  const count=(x,max)=>Number.isSafeInteger(x)&&x>=0&&x<=max
  if(data.format!==format||!count(tick,24)||!count(authorRevision,Number.MAX_SAFE_INTEGER)||
    !Object.hasOwn(d.regions,at)||typeof who!=='string'||!who||
    !Array.isArray(learned)||new Set(learned).size!==learned.length||
    !learned.every(k=>d.capabilities.includes(k)&&!d.inhabitants[d.resident].has.includes(k))||
    !Array.isArray(walk)||walk[0]!=='slip'||!count(guidedSteps,walk.length-1)||
    (has(d,'violet')?false:walk.length!==1)||
    (has(d,'bellwater')?(!bell||!count(bell.reviews,1)||bell.screen!==initialBell().screen):bell!==null||who!==d.resident)||
    (guidedSteps&&!bell?.reviews)||
    (has(d,'river')?(!desk||!count(desk.rev,6)||![desk.keeper,desk.water].every(k=>['E','W'].includes(k))||
    ![null,'E','W'].includes(desk.pending)||desk.pending===desk.keeper||
    !['Bea','Ren'].every(k=>[true,false,null].includes(desk.accounts?.[k]))):desk!==null)||
    learned.length+walk.length-1+(desk?.rev??0)+(bell?.reviews??0)>tick)throw Error('Invalid local checkpoint')
  if(has(d,'violet'))channel(walk,d.edition)
}
export function listWorlds(){
  return Array.from({length:localStorage.length},(_,i)=>localStorage.key(i))
    .filter(k=>k?.startsWith(prefix)).map(k=>k.slice(prefix.length)).sort()
}
async function session(ref,initial,store=localStorage,locks=navigator.locks){
  if(!/^[a-z][a-z0-9-]{0,39}$/.test(ref))throw Error('Choose a lowercase save name starting with a letter')
  if(!locks)throw Error('Use localhost or HTTPS with Web Locks')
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
      const s={...data,revision:JSON.stringify(data.definition),b:!!data.bell,r:!!data.desk,
        program:data.bell?.reviews?{runs:data.guidedSteps}:null}
      if(c.op==='edit'){
        validateEdit(s,c.definition)
        const revision=JSON.stringify(c.definition)
        if(revision!==s.revision){
          s.definition=c.definition
          s.revision=revision
          s.authorRevision++
        }
      }
      result=projection.run(project=>{
        const out=executeTurn(s,c,k=>k,project,(_,cmd)=>bellService(s,cmd),(_,cmd)=>river(s,cmd))
        const {definition,authorRevision,tick,at,who,learned,walk,guidedSteps,bell,desk}=s
        const next=JSON.stringify({format,definition,authorRevision,tick,at,who,learned,walk,guidedSteps,bell,desk})
        if(seed||c.op!=='look')store.setItem(key,next)
        seen=seed||c.op!=='look'?next:raw
        return out
      })
      return structuredClone(result.state)
    })
  }
  await run({op:'look'},initial)
  return {
    get current(){return structuredClone(result.state)},
    get constitution(){return structuredClone(result.definition)},
    get revision(){return result.revision},
    get propagation(){return structuredClone(result.trace)},
    checkpoint(){return JSON.parse(seen)},
    look:()=>run({op:'look'}),
    async act(action){
      if(!['walk','review','step','pilot','river','learn'].includes(action?.op))throw Error('Invalid action')
      return run({tick:result.state.tick,...structuredClone(action),expectedRevision:result.revision})
    },
    async edit(input){
      return run({op:'edit',definition:constitute(input),tick:result.state.tick,expectedRevision:result.revision})
    },
    async render(options){
      const world=earth(structuredClone(result.state)),view=sky(world,options)
      return {world,view,...pixels(await scene(world,view,bellMesh),view.angle)}
    }
  }
}
export const openWorld=ref=>session(ref)
export const restoreWorld=(ref,input)=>session(ref,structuredClone(input))
export async function createWorld(ref,input=primeWorld()){
  const d=constitute(input)
  return session(ref,{format,definition:d,authorRevision:0,tick:0,at:d.inhabitants[d.resident].at,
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
