import {shareMatter} from './stage-matter.mjs'
// Authoring side only. A recipe can select data, never an executable or a URL.
import {existsSync} from 'node:fs'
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
export function stageEligible(m){
  if(!keys(m,['kind','geocube','rooms','links','lights'])||m.kind!=='stage'||
    !keys(m.geocube,['from','era','palette'])||m.geocube.era!=='gen-7'||
    typeof m.geocube.from!=='string'||!/^[a-z0-9-]{1,48}$/.test(m.geocube.from)||!Array.isArray(m.rooms)||m.rooms.length!==1||
    !Array.isArray(m.links)||m.links.length||!Array.isArray(m.lights)||!m.lights.length||m.lights.length>8)return false
  const r=m.rooms[0]
  return keys(r,['id','x','y','w','d','h'])&&typeof r.id==='string'&&/^[\w-]{1,48}$/.test(r.id)&&
    [r.x,r.y,r.w,r.d].every(Number.isInteger)&&Math.abs(r.x)<=128&&Math.abs(r.y)<=128&&
    r.w>=2&&r.w<=32&&r.d>=2&&r.d<=32&&Number.isFinite(r.h)&&r.h>=2.5&&r.h<=16&&
    m.lights.every(l=>keys(l,['at','color','intensity','radius','cast'])&&point(l.at)&&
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

function compile(m){
  if(!stageEligible(m))throw Error('Unsupported resident stage. Use the standalone stage exporter.')
  const file=fileURLToPath(new URL('./stage-compiler.mjs',import.meta.url))
  const page=execFileSync(process.execPath,[file],{input:JSON.stringify(m),encoding:'utf8',maxBuffer:48*1024*1024,
    env:{...process.env,MOJULO_UI_NO_FETCH:'1',MOJULO_SEMANTIC_INDEX_DISABLED:'1'}})
  const get=name=>{
    const line=page.split('\n').find(x=>x.startsWith('const '+name+' = '))
    if(!line?.endsWith(';'))throw Error('Stage renderer contract changed')
    return JSON.parse(line.slice(name.length+9,-1))
  }
  const camera=get('CAMS')[0],groups=get('GROUPS').map(g=>g.name)
  if(!point(camera.pos)||!point(camera.target)||!Number.isFinite(camera.vfov))throw Error('Invalid spawn camera')
  const id=digest(m)
  return {id,camera,groups,gem:stageGem(id),sha:hash('sha256',page),gzip:gzipSync(page,{level:5}).toString('base64')}
}

export function prepareStage(pin,cache){
  if(pin.kind!=='stage'||digest(pin.manifest)!==pin.digest)throw Error('Invalid stage binding')
  if(cache.asset?.id!==pin.digest)cache.asset=compile(pin.manifest)
  return cache.asset
}

// Additional lamp positions are explicitly authored, finite variants of the same
// pin. A moved lamp affects baked surface attributes as well as the live lights.
export function prepareStages(definition,moves=[],share=false){
  if(!Array.isArray(moves)||moves.some(m=>!m||!stageEligible(definition.recipes?.[m.region]?.manifest)))
    throw Error('Expected light moves for prepared regions')
  const stages={}
  for(const [region,pin] of Object.entries(definition.recipes??{})){
    if(pin.kind!=='stage'||!stageEligible(pin.manifest))continue
    if(!moves.length&&!hasCompiler())return
    stages[pin.digest]??=prepareStage(pin,{})
    const family=[{id:pin.digest,lights:pin.manifest.lights}]
    for(const move of moves.filter(m=>m.region===region)){
      if(family.length>=8||!Number.isInteger(move.index)||!pin.manifest.lights[move.index]||
        !keys(move,['region','index','at','color','cast'])||(move.at!==undefined&&!point(move.at)))throw Error('Invalid stage light move')
      const m=structuredClone(pin.manifest)
      const {region:at,index,...edits}=move
      Object.assign(m.lights[index],edits)
      const id=digest(m)
      if(!family.some(x=>x.id===id)){
        stages[id]??=compile(m)
        family.push({id,lights:m.lights})
      }
    }
    for(const {id} of family)(stages[id].choices??={})[region]=family
  }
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
