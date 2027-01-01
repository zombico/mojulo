// Local, disposable evidence from manual previews. Never part of a resident save.
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync,mkdirSync,renameSync,lstatSync,unlinkSync} from 'node:fs'
import {randomUUID,hash} from 'node:crypto'
import {studioRoot} from '../world/named.mjs'
import {digest} from './inherit.mjs'

const format='mojulo.manual/2'
const ceiling=2*1024*1024
function version(root){
  const files=['lineage.mjs','manual.mjs','inherit.mjs','evidence.mjs','refresh.mjs',
    '../graph/views/science/mechanics-view.js','../graph/worlds/motion-vocabulary.js',
    '../graph/polygonizer/station-loft.js'].map(f=>new URL(f,import.meta.url))
  for(const f of ['participation','light','sati'])files.push(join(root,'world',f+'.mjs'))
  return digest([format,process.versions.node,...files.map(f=>hash('sha256',readFileSync(f)))])
}
function load(file,key){
  try{
    const st=lstatSync(file)
    if(!st.isFile()||st.size>ceiling)return []
    const {entries,checksum}=JSON.parse(readFileSync(file,'utf8'))
    if(!Array.isArray(entries)||entries.length>8||digest([key,entries])!==checksum)return []
    return entries
  }catch{return []}
}
function save(dir,file,key,entry){
  const tmp=join(dir,randomUUID()+'.tmp')
  try{
    mkdirSync(dir,{recursive:true,mode:0o700})
    if(!lstatSync(dir).isDirectory())return false
    const entries=load(file,key).filter(r=>r.source!==entry.source).slice(-7).concat(entry)
    const bytes=JSON.stringify({entries,checksum:digest([key,entries])})
    if(Buffer.byteLength(bytes)>ceiling)return false
    writeFileSync(tmp,bytes,{mode:0o600,flag:'wx'})
    renameSync(tmp,file)
    return true
  }catch{try{unlinkSync(tmp)}catch{}return false}
}
// Require the same execution shape and unchanged unobserved content.
function projection(manifest,{nodes,ops}){
  const masked=structuredClone(manifest)
  for(const {parts} of nodes){
    const target=parts.slice(0,-1).reduce((o,k)=>o[k],masked)
    target[parts.at(-1)]=null
  }
  return digest([masked,nodes.map(x=>x.parts),ops])
}
export async function remember(row,input,api,root,derive,dir=studioRoot()+'.manual'){
  let records,key,file,source,skandha,indexLight,propagateLight
  try{
    if(Buffer.byteLength(JSON.stringify(row.manifest))>65536)return derive(row,input,api)
    const loadModule=name=>import(pathToFileURL(join(root,'world',name+'.mjs')).href)
    ;({skandha}=await loadModule('sati'))
    ;({indexLight,propagateLight}=await loadModule('light'))
    key=digest([version(root),input,row.ref])
    file=join(dir,key.slice(7)+'.json')
    if(lstatSync(dir,{throwIfNoEntry:false})?.isSymbolicLink())return derive(row,input,api)
    source=digest(row.manifest)
    const entries=load(file,key)
    // Same holder/question/scope projection as SATI, outside the play ledger.
    const events=entries.map((e,id)=>({id,origin:id,who:'Studio',question:'Manual',scope:e.source,value:e}))
    records=[...skandha(events).latest.values()].map(e=>e.value)
    const hit=records.find(e=>e.source===source)
    if(hit){
      const {result}=hit
      return {...result,manual:{...result.manual,compilations:0,
        memory:{mode:'exact',reused:result.manual.fieldsTested,retested:0}}}
    }
  }catch{return derive(row,input,api)}
  let graph,signature,reused=0,changed=[],routed=[]
  function select(next){
    if(!next)return
    graph=next
    signature=projection(row.manifest,graph)
    const edges=graph.ops.flatMap(({paths},i)=>paths.flatMap(path=>
      [['field:'+path,'op:'+i],['op:'+i,'field:'+path]]))
    const index=indexLight(edges)
    let best
    for(const record of records){
      if(record.signature!==signature)continue
      const delta=graph.nodes.filter((x,i)=>x.value!==record.graph.nodes[i].value).map(x=>x.path)
      if(!delta.length)continue
      const dirty=[...propagateLight(index,delta.map(k=>'field:'+k)).targets]
        .filter(k=>k.startsWith('field:')).map(k=>k.slice(6))
      if(!best||dirty.length<best.dirty.length)best={record,delta,dirty}
    }
    if(!best)return
    changed=best.delta
    routed=best.dirty
    const prior=best.record.result
    const keep=new Map([...prior.fields,...prior.unconfirmed].map(x=>[x.path,x]))
    for(const k of routed)keep.delete(k)
    reused=keep.size
    return keep
  }
  const result=await derive(row,input,api,select)
  if(result.manual.status!=='sampled')return result
  const written=save(dir,file,key,{source,signature:signature??null,graph:graph??null,result})
  const memory={mode:reused?'selective':records.length?'rebuild':'cold',
    reused,retested:result.manual.fieldsTested-reused,written}
  if(reused)Object.assign(memory,{changed,routed})
  return {...result,manual:{...result.manual,memory}}
}
