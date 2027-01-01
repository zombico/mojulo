import {validateObject} from './object.mjs'
import {manifestHarbour} from './shrine.mjs'
import {validateLayout} from './spatial.mjs'
// Hash only JSON content, independent of key order and library metadata.
// Array order (including layer order) matters. Never load referenced resources.
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
export function canonical(value,depth=0){
  if(depth>96)throw Error('Recipe nesting exceeds 96 levels')
  if(Array.isArray(value))return '['+value.map(x=>canonical(x,depth+1)).join(',')+']'
  if(!record(value))return JSON.stringify(value)
  return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k],depth+1)).join(',')+'}'
}
export const kindOf=manifest=>manifest?.kind??'sketch'
const bounded=n=>Number.isFinite(n)&&Math.abs(n)<=100000
const triple=v=>Array.isArray(v)&&v.length===3&&v.every(bounded)
function validBox(b){
  return (b?.massKg===undefined||Number.isFinite(b.massKg)&&b.massKg>0&&b.massKg<=100000)&&
    (b?.movable===undefined||typeof b.movable==='boolean')&&triple(b?.at)&&triple(b.size)&&b.size.every(n=>n>0)&&bounded(b.turn??0)
}
export function validateRecipes(d){
  if(!Object.hasOwn(d,'recipes'))return
  const pins=d.recipes
  if(!record(pins))throw Error('Expected recipes by region')
  if(new TextEncoder().encode(JSON.stringify(pins)).length>32768)throw Error('World recipe snapshots exceed 32 KiB')
  const objects=new Set()
  for(const [at,p] of Object.entries(pins)){
    if(!Object.hasOwn(d.regions,at)||!record(p)||!record(p.manifest)||
      typeof p.ref!=='string'||!/^[a-zA-Z0-9_.:-]{1,128}$/.test(p.ref)||
      typeof p.kind!=='string'||!/^[a-zA-Z0-9_.:-]{1,128}$/.test(p.kind)||p.kind!==kindOf(p.manifest)||
      typeof p.digest!=='string'||!/^sha256:[a-f0-9]{64}$/.test(p.digest))
      throw Error('Invalid recipe binding at '+at)
    if(Object.hasOwn(p,'study')){
      const s=p.study
      if(!record(s)||s.schema!=='mojulo.study/1'||!['direct','revise','select','interpret','independent'].includes(s.mode)||
        ![s.concept,s.proof].every(v=>typeof v==='string'&&v.trim()&&v.length<=500)||
        !Array.isArray(s.sources)||s.sources.length>4||!Array.isArray(s.transfers)||s.transfers.length>24||
        !s.sources.every(x=>record(x)&&typeof x.id==='string'&&/^sha256:[a-f0-9]{64}$/.test(x.digest)))
        throw Error('Invalid recipe study')
    }
    validateLayout(p)
    if(Object.hasOwn(p,'object')!==Object.hasOwn(p,'objectDigest'))throw Error('Missing object or digest')
    if(Object.hasOwn(p,'object')){
      validateObject(d,at,p,canonical)
      if(objects.has(p.object.ref))throw Error('Duplicate object ref')
      objects.add(p.object.ref)
    }
    if(Object.hasOwn(p,'performer')){
      const a=p.performer
      if(p.kind!=='stage'||!record(a)||Object.keys(a).length!==5||a.role!==d.resident||
          d.inhabitants?.[a.role]?.at!==at||!d.capabilities?.includes(a.skill)||
          typeof a.ref!=='string'||!/^[a-zA-Z0-9_.:-]{1,128}$/.test(a.ref)||
          ![a.source,a.resource].every(v=>typeof v==='string'&&/^sha256:[a-f0-9]{64}$/.test(v)))
        throw Error('Invalid stage performer')
    }
    if(p.kind==='greybox'){
      const {blocks}=p.manifest
      if(!Array.isArray(blocks)||!blocks.length||blocks.length>256||!blocks.every(validBox))
        throw Error('Expected 1–256 greybox blocks with finite positions and positive dimensions')
    }
  }
}
// Persist the result as an ordinary physical snapshot. A restored world
// must agree with its intent even if a replacement block list hashes correctly.
export function verifyShrine(d){
  if(!d.shrine)return
  const pin=d.recipes?.[d.shrine.at]
  if(!pin||pin.layout!==undefined||canonical(pin.manifest)!==canonical(manifestHarbour(d).manifest))
    throw Error('Shrine snapshot disagrees with its constitution')
}
export async function portableDigest(manifest){
  const bytes=new TextEncoder().encode(canonical(manifest))
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  return 'sha256:'+Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
}
export async function verifyPortable(d){
  verifyShrine(d)
  for(const pin of Object.values(d.recipes??{})){
    if(pin.study&&pin.ref!=='study-'+(await portableDigest({manifest:pin.manifest,study:pin.study})).slice(7))throw Error('Study digest mismatch')
    if(pin.object&&await portableDigest(pin.object)!==pin.objectDigest)throw Error('Object digest mismatch')
    if(await portableDigest(pin.manifest)!==pin.digest)throw Error('Recipe digest mismatch')
  }
}
