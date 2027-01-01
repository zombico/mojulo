import {shareMatter} from './stage-matter.mjs'
// Authoring side only. A recipe can select data, never an executable or a URL.
import {existsSync,mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {hash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {digest} from './recipe-node.mjs'
import {stageGem} from './render/stage.mjs'

const keys=(obj,list)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).every(k=>list.includes(k))
const point=at=>Array.isArray(at)&&at.length===3&&at.every(n=>Number.isFinite(n)&&Math.abs(n)<=256)
// A deliberately small admission surface for the first gen-7 interiors.
// More elaborate sets continue to use their normal standalone authoring path.
function furniture(m,r){
  if(m.dress!==undefined&&m.dress!==false)return false
  if(m.props===undefined)return true
  const ids=new Set()
  return Array.isArray(m.props)&&m.props.length<=24&&m.props.every(p=>{
    if(!keys(p,['id','kind','room','at','facing','scale','finish'])||
       typeof p.id!=='string'||!/^[\w-]{1,48}$/.test(p.id)||ids.has(p.id))return false
    ids.add(p.id)
    return ['workbench','press','tool-chest'].includes(p.kind)&&p.room===r.id&&
      Array.isArray(p.at)&&p.at.length===2&&p.at.every(Number.isFinite)&&
      ['+x','-x','+y','-y'].includes(p.facing)&&
      (p.scale===undefined||Number.isFinite(p.scale)&&p.scale>=.25&&p.scale<=4)&&
      [undefined,'kit','oak','steel'].includes(p.finish)
  })
}
export function stageEligible(m){
  if(!keys(m,['kind','geocube','rooms','links','lights','props','dress'])||m.kind!=='stage'||
    !keys(m.geocube,['from','era','palette'])||m.geocube.era!=='gen-7'||
    typeof m.geocube.from!=='string'||!/^[a-z0-9-]{1,48}$/.test(m.geocube.from)||!Array.isArray(m.rooms)||m.rooms.length!==1||
    !Array.isArray(m.links)||m.links.length||!Array.isArray(m.lights)||!m.lights.length||m.lights.length>8)return false
  const r=m.rooms[0]
  return keys(r,['id','x','y','w','d','h'])&&typeof r.id==='string'&&/^[\w-]{1,48}$/.test(r.id)&&
    [r.x,r.y,r.w,r.d].every(Number.isInteger)&&Math.abs(r.x)<=128&&Math.abs(r.y)<=128&&
    r.w>=2&&r.w<=32&&r.d>=2&&r.d<=32&&Number.isFinite(r.h)&&r.h>=2.5&&r.h<=16&&
    furniture(m,r)&&m.lights.every(l=>keys(l,['at','color','intensity','radius','cast'])&&point(l.at)&&
      (l.cast===undefined||l.cast==='authored')&&
      (l.color===undefined||typeof l.color==='string'&&/^#[0-9a-f]{6}$/i.test(l.color))&&
      [l.intensity??1,l.radius??1].every(n=>Number.isFinite(n)&&n>=0&&n<=128))
}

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
export function prepareStages(definition,moves=[],share=false){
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
  if(share&&assets.length>1&&assets.every(a=>Object.keys(a.choices).length===1)&&
    new Set(assets.map(a=>Object.keys(a.choices)[0])).size===1){
    try{shareMatter(assets)}
    catch(error){
      if(!error.message.startsWith('Cannot share '))throw error
      for(const a of assets)a.fallback=error.message
    }
  }
  return Object.keys(stages).length?stages:undefined
}
