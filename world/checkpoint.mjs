import {validateMotion,validateLoad} from './spatial.mjs'
import {validateWork} from './cosmos.mjs'
import {validateBodyState} from './stand.mjs'
import {validateMemory} from './sati.mjs'
import {validateCounters} from './time.mjs'
import {constitute} from './constitution.mjs'
import {channel,validateLandscape} from './turn.mjs'
export const format='mojulo-local-1'
export const has=(d,kind)=>Object.values(d.regions).includes(kind)
export function validate(data){
  const {definition:d,tick,at,who,learned,walk,authorRevision,guidedSteps,bell,desk}=data
  constitute(d)
  if(data.upkeep!==undefined){
    const id=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(x)
    if(!Array.isArray(data.upkeep)||!data.upkeep.length||data.upkeep.length>tick||
      !data.upkeep.every((e,i,a)=>e&&Object.keys(e).length===5&&Number.isInteger(e.tick)&&
        e.tick>(a[i-1]?.tick??0)&&e.tick<=tick&&id(e.at)&&id(e.who)&&
        Number.isInteger(e.block)&&e.block>=1&&e.block<=256&&['repair','prune','drain'].includes(e.kind)&&
        !data.motion?.history?.some(m=>m.tick===e.tick)&&!data.motion?.handling?.some(m=>m.tick===e.tick)))
      throw Error('Invalid upkeep history')
  }
  validateMotion(data)
  validateLandscape(data)
  validateWork(d,data.work,tick,data.memory)
  validateBodyState(d,data.physical,tick)
  validateLoad(data)
  validateMemory(d,data.memory,tick,authorRevision)
  for(const event of data.memory??[]){
    const read=d.inquiries[event.question].read
    if(event.kind==='observe'&&read.startsWith('repair:')&&
      (event.who!==d.resident||!data.work?.some(e=>e.turn<event.turn&&e.site?.witness&&
       e.trade.startsWith('install ')&&e.who===read.slice(7))))throw Error('Missing repair demonstration')
  }
  validateCounters(d,data.clocks,tick)
  const count=(x,max)=>Number.isSafeInteger(x)&&x>=0&&x<=max
  if(data.format!==format||!count(tick,24)||!count(authorRevision,Number.MAX_SAFE_INTEGER-1)||
    !Object.hasOwn(d.regions,at)||typeof who!=='string'||!who||
    !Array.isArray(learned)||new Set(learned).size!==learned.length||
    !learned.every(k=>d.capabilities.includes(k)&&!d.inhabitants[d.resident].has.includes(k))||
    !Array.isArray(walk)||walk[0]!=='slip'||!count(guidedSteps,walk.length-1)||
    (has(d,'violet')?false:walk.length!==1)||
    (has(d,'bellwater')?(!bell||!count(bell.reviews,1)||!/^[a-f0-9]{16}$/.test(who)||typeof bell.screen!=='string'):bell!==null||who!==d.resident)||
    (guidedSteps&&!bell?.reviews)||
    (has(d,'river')?(!desk||!count(desk.rev,6)||![desk.keeper,desk.water].every(k=>['E','W'].includes(k))||
    ![null,'E','W'].includes(desk.pending)||desk.pending===desk.keeper||
    !['Bea','Ren'].every(k=>[true,false,null].includes(desk.accounts?.[k]))):desk!==null)||
    Object.values(data.physical?.trained??{}).flat().length+Number(!!data.physical?.last)+(data.upkeep?.length??0)+(data.work?.length??0)+(data.motion?.history.filter(m=>!data.work?.some(e=>e.turn===m.tick&&e.site?.team&&e.trade.startsWith('install '))).length??0)+(data.motion?.handling?.length??0)+(data.memory?.length??0)+learned.length+walk.length-1+(desk?.rev??0)+(bell?.reviews??0)>tick)throw Error('Invalid local checkpoint')
  if(has(d,'violet'))channel(walk,d.edition)
}

// Shared by the studio file picker and CLI. Never evaluate or mount imported HTML.
export function readCheckpoint(text){
  if(typeof text!=='string'||text.length>16*1024*1024)throw Error('Expected a world file up to 16 MiB')
  const marker='<script type="application/json" id="payload">'
  const start=text.indexOf(marker)
  try{
    if(start<0)return JSON.parse(text)
    const end=text.indexOf('</scr'+'ipt>',start)
    if(end>=0)return JSON.parse(text.slice(start+marker.length,end)).checkpoint
  }catch{}
  throw Error('Choose a saved Mojulo HTML or checkpoint JSON file')
}
