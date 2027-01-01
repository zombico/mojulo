import {shareMatter} from './stage-matter.mjs'
// Authoring side only. A recipe can select data, never an executable or a URL.
import {existsSync,mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {hash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {digest} from './recipe-node.mjs'
import {planLighting,lightingFallback} from './golden.mjs'
import {reviewStage} from './stage-review.mjs'
import {stageGem} from './render/stage.mjs'

import {stageEligible,keys,point} from './stage-checks.mjs'
export {stageEligible}

// A runtime-only installation can still export the original map without core.
function hasCompiler(){
  if(existsSync(new URL('../control/scripts/register-loader.mjs',import.meta.url)))return true
  try{createRequire(import.meta.url).resolve('mojulo/package.json');return true}
  catch{return false}
}

// Process-local, before family sharing or motion can mutate an asset.
// Only seeded gen-7 inputs qualify. Never load executable pages from a save.
const pages=new Map(),limit=24*1024*1024
let retained=0,hits=0,compiled=0
export const stageStats=()=>({hits,compiled,retained,entries:pages.size})
function remember(id,bytes,ready){
  if(bytes.length>limit)return
  while(pages.size>=8||retained+bytes.length>limit){
    const oldest=pages.keys().next().value
    retained-=pages.get(oldest).bytes.length
    pages.delete(oldest)
  }
  pages.set(id,{bytes,metadata:structuredClone(ready)})
  retained+=bytes.length
}
function asset(id,page){
  const get=name=>{
    const line=page.split('\n').find(x=>x.startsWith('const '+name+' = '))
    if(!line?.endsWith(';'))throw Error('Stage renderer contract changed')
    return JSON.parse(line.slice(name.length+9,-1))
  }
  const camera=get('CAMS')[0],groups=get('GROUPS').map(g=>g.name)
  if(!point(camera.pos)||!point(camera.target)||!Number.isFinite(camera.vfov))throw Error('Invalid spawn camera')
  return {id,camera,groups,gem:stageGem(id),sha:hash('sha256',page)}
}

function compile(rows){
  const result={},missing=[]
  for(const [id,m] of rows){
    if(!stageEligible(m))throw Error('Unsupported resident stage. Use the standalone stage exporter.')
    if(id!==digest(m))throw Error('Invalid stage binding')
    const seeded=Number.isSafeInteger(m.geocube.palette?.seed)
    const saved=seeded&&pages.get(id)
    if(saved){
      pages.delete(id)
      pages.set(id,saved)
      hits++
      result[id]={...structuredClone(saved.metadata),gzip:saved.bytes.toString('base64')}
    }else missing.push({id,m,seeded})
  }
  const file=fileURLToPath(new URL('./stage-compiler.mjs',import.meta.url))
  while(missing.length){
    const batch=missing.splice(0,missing.slice(0,4).every(x=>x.seeded)?4:1)
    const manifests=batch.map(x=>x.m)
    const dir=batch.length>1||manifests[0].props?.length?mkdtempSync(join(tmpdir(),'mojulo-stage-')):null
    try{
      const output=execFileSync(process.execPath,dir?[file,dir]:[file],{
        input:JSON.stringify(dir?manifests:manifests[0]),encoding:'utf8',maxBuffer:48*1024*1024,
        env:{...process.env,MOJULO_UI_NO_FETCH:'1',MOJULO_SEMANTIC_INDEX_DISABLED:'1'}})
      for(const [i,{id,seeded}] of batch.entries()){
        const page=dir?readFileSync(join(dir,String(i)),'utf8'):output
        const ready=asset(id,page)
        if(batch[i].m.props?.length){
          ready.forms=JSON.parse(readFileSync(join(dir,i+'.forms'),'utf8'))
          ready.props=batch[i].m.props.map(({id,kind,room,finish='kit'})=>({id,kind,room,finish}))
          if(ready.props.some(p=>!ready.groups.includes('stage:prop:'+p.id)))throw Error('Lost stage prop identity')
        }
        const bytes=gzipSync(page,{level:5})
        result[id]={...ready,gzip:bytes.toString('base64')}
        if(seeded)remember(id,bytes,ready)
        compiled++
      }
    }finally{if(dir)rmSync(dir,{recursive:true,force:true})}
  }
  return result
}

export function prepareStage(pin,cache){
  if(pin.kind!=='stage'||digest(pin.manifest)!==pin.digest)throw Error('Invalid stage binding')
  if(cache.asset?.id!==pin.digest)cache.asset=compile([[pin.digest,pin.manifest]])[pin.digest]
  return cache.asset
}

// Additional lamp positions are explicitly authored, finite variants of the same
// pin. A moved lamp affects baked surface attributes as well as the live lights.
export function prepareStages(definition,moves=[],share=false,policy=null){
  if(!Array.isArray(moves)||moves.some(m=>!m||!stageEligible(definition.recipes?.[m.region]?.manifest)))
    throw Error('Expected light moves for prepared regions')
  const stages={},inputs=new Map()
  for(const [region,pin] of Object.entries(definition.recipes??{})){
    if(pin.kind!=='stage'||!stageEligible(pin.manifest))continue
    if(!moves.length&&!hasCompiler())return
    if(pin.digest!==digest(pin.manifest))throw Error('Invalid stage binding')
    inputs.set(pin.digest,pin.manifest)
    stages[pin.digest]??={}
    const family=[{id:pin.digest,lights:pin.manifest.lights}]
    for(const move of moves.filter(m=>m.region===region)){
      if(family.length>=8||!Number.isInteger(move.index)||!pin.manifest.lights[move.index]||
        !keys(move,['region','index','at','color','cast'])||(move.at!==undefined&&!point(move.at)))throw Error('Invalid stage light move')
      const m=structuredClone(pin.manifest)
      const {region:at,index,...edits}=move
      Object.assign(m.lights[index],edits)
      const id=digest(m)
      if(!family.some(x=>x.id===id)){
        inputs.set(id,m)
        stages[id]??={}
        family.push({id,lights:m.lights})
      }
    }
    for(const {id} of family)(stages[id].choices??={})[region]=family
  }
  const prepared=compile(inputs)
  for(const id of Object.keys(stages))stages[id]={...prepared[id],...stages[id]}
  // If a region shares pins with another region, keep the independent pages.
  const assets=Object.values(stages)
  const family=share&&assets.length>1&&assets.every(a=>Object.keys(a.choices).length===1)&&
    new Set(assets.map(a=>Object.keys(a.choices)[0])).size===1
  let select
  if(policy&&(family||assets.length===1)){
    const a=assets[0]
    const review=policy.lamps==='retain'?null:reviewStage(inputs.get(a.id))
    const fallback=lightingFallback(policy,review)
    // Avoid even opening the compressed page when the room already rules
    // out specialization. Keep the process cache in its original form.
    if(fallback){
      for(const asset of assets)asset.lighting=fallback
    }else if(family){
      select=page=>planLighting(page,policy,review)
    }else{
      const page=gunzipSync(Buffer.from(a.gzip,'base64')).toString()
      if(hash('sha256',page)!==a.sha)throw Error('Invalid stage source')
      const plan=planLighting(page,policy,review)
      a.lighting=plan.rule
      if(plan.page!==page){
        a.gzip=gzipSync(plan.page,{level:5}).toString('base64')
        a.sha=hash('sha256',plan.page)
      }
    }
  }
  if(family){
    try{shareMatter(assets,select)}
    catch(error){
      if(!error.message.startsWith('Cannot share '))throw error
      for(const a of assets)a.fallback=error.message
    }
  }
  return Object.keys(stages).length?stages:undefined
}
