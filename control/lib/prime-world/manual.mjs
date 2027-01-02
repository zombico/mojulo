import {recorder} from './lineage.mjs'
// A bounded experiment on trusted, pure projections of JSON. No editor or save writes.
import {canonical,inherit} from './inherit.mjs'
import {loadRuntime} from './runtime.mjs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const unsafe=new Set(['__proto__','prototype','constructor','toJSON'])
const pointer=parts=>'/'+parts.map(k=>k.replaceAll('~','~0').replaceAll('/','~1')).join('/')
function observe(object,onRead,parts=[],read){
  return new Proxy(object,{get(o,k){
    const v=Reflect.get(o,k)
    if(typeof k!=='string'||unsafe.has(k)||Array.isArray(o)&&!/^\d+$/.test(k))return v
    const path=[...parts,k]
    if(v&&typeof v==='object')return observe(v,onRead,path,read)
    if(Number.isFinite(v)||v===undefined&&!Reflect.has(o,k))onRead(path,v)
    return read&&Number.isFinite(v)?read(pointer(path),v):v
  }})
}
// Observe what the installed resident actually reads, including during a landing.
// Source digests and copies of unused metadata are never evidence of effect.
export function outputs(d,api){
  const data={links:d.links,time:d.time??null}
  for(const [name,pin] of Object.entries(d.recipes)){
    const {inheritance,...scene}=pin.manifest
    data[name+' geometry']=[scene,pin.layout??null]
    for(const [k,v] of Object.entries(inheritance??{}))
      if(Number.isFinite(v)&&k.endsWith('Seconds'))data[name+' '+k]=v
  }
  for(const op of ['collection','residentShape']){
    const reads={}
    const view=observe(d,(parts,v)=>{if(Number.isFinite(v))reads[pointer(parts)]=v})
    if(op==='collection'){
      const history=Object.entries(d.recipes).map(([at,p])=>({tick:1,from:at,to:at,parts:[{at,digest:p.digest,end:[0,0,0]}]}))
      api.collection({definition:view,tick:1,motion:{history}})
    }else api.residentShape(view)
    if(Object.keys(reads).length)data[op+' inputs']=reads
  }
  return Object.fromEntries(Object.entries(data).map(([k,v])=>[k,canonical(v)]))
}
export async function derive(row,input,api,select){
  if(Buffer.byteLength(JSON.stringify(row.manifest))>65536)return {manual:{status:'size limit',fieldsTested:0},fields:[]}
  const candidates=new Map(),fields=[],unconfirmed=[]
  let attempts=0,limited=false
  const trace=recorder()
  const track=(m,eligible)=>observe(m,(parts,value)=>{
    const path=pointer(parts)
    if(candidates.has(path))return
    if(path.length>160||parts.length>12||candidates.size>=48){limited=true;return}
    candidates.set(path,{parts,value})
  },[],eligible&&select?trace.read:null)
  async function compile(manifest,trace){
    attempts++
    return (await inherit(input,()=>({...row,manifest}),trace)).definition
  }
  const original=JSON.parse(JSON.stringify(await compile(structuredClone(row.manifest),track)))
  const before=outputs(original,api)
  const prior=limited?null:select?.(trace.graph(candidates))
  for(const [path,{parts,value}] of candidates){
    const delta=Math.max(.25,Math.abs(value??0)*.1)
    const tests=value===undefined?[2,9]:[value-delta,value+delta]
    let measured=false,changed,firstSample
    const previous=prior?.get(path)
    if(previous){
      changed=previous.effects
      measured=previous.reason==='no measured change'
    }
    for(const probe of previous?[]:tests){
      const m=structuredClone(row.manifest)
      let target=m
      for(const key of parts.slice(0,-1))target=target[key]
      if(!Object.hasOwn(target,parts.at(-1))&&Object.getPrototypeOf(target)!==Object.prototype)continue
      target[parts.at(-1)]=probe
      try{
        const after=outputs(await compile(m),api)
        measured=true
        // A missing boolean switch may react to the presence of any
        // truthy number. Require a response to magnitude, not just presence.
        if(value===undefined&&!firstSample){firstSample=after;continue}
        const reference=firstSample??before
        const effects=Object.keys({...reference,...after}).filter(k=>reference[k]!==after[k])
        if(effects.length){changed=effects;break}
      }catch{ /* A rejected neighbour is not evidence of a control. */ }
    }
    const entry={path,value:value??null,...(value===undefined?{omitted:true}:{})}
    if(changed){
      const parent=parts.slice(0,-1).reduce((o,k)=>o[k],row.manifest)
      const owners=Object.entries(original.recipes).filter(([,p])=>Object.values(p.manifest.inheritance??{}).some(v=>v&&typeof v==='object'&&canonical(v)===canonical(parent)))
      if(owners.length===1){
        entry.region=owners[0][0]
        const unit=owners[0][1].manifest.inheritance.unit
        if(unit)entry.unit=unit
      }
      fields.push({...entry,effects:changed})
    }else if(value!==undefined)unconfirmed.push({...entry,reason:measured?'no measured change':'no valid neighbour'})
  }
  const scope=[...new Set(Object.values(original.recipes).map(p=>p.manifest.inheritance?.scope).filter(Boolean))]
  return {manual:{status:limited?'partial':'sampled',fieldsTested:candidates.size,compilations:attempts,scope,
    basis:'Numeric reads tested on private copies. Effects refer to compiled outputs or inputs read by the resident. An omitted value uses the faculty default. Paths use zero-based indexes. A sample cannot establish all valid values.'},
    fields,unconfirmed,edit:'For authorized edits call update_sketch (pack_diagram) with ref set to recipeRef and patch [{op:"set",path:one measured path,value:number}]. Preview again before refresh.'}
}
export async function manual(row,input){
  try{
    const {root}=await loadRuntime()
    const api=await import(pathToFileURL(join(root,'world/participation.mjs')).href)
    const {remember}=await import('./evidence.mjs')
    return await remember(row,input,api,root,derive)
  }catch{return {manual:{status:'unavailable'},fields:[]}}
}
