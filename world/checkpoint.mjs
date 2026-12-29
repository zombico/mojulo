import {validateCharacter} from './character.mjs'
import {change,names} from './river-rules.mjs'
import {validateMotion,validateLoad} from './spatial.mjs'
import {validateWork} from './cosmos.mjs'
import {validateBodyState} from './stand.mjs'
import {validateMemory} from './sati.mjs'
import {validateCounters} from './time.mjs'
import {constitute} from './constitution.mjs'
import {channel,validateLandscape} from './turn.mjs'
export const format='mojulo-local-1'
export const has=(d,kind)=>Object.values(d.regions).includes(kind)
// This allowlist is the same for native, browser and standalone returns.
const optional=['upkeep','land','motion','character','physical','work','memory','clocks']
export function publicCheckpoint(s,{bell,desk,guidedSteps}=s){
  const {definition,authorRevision,tick,at,who,learned,walk}=s
  const data={format}
  for(const name of optional)if(s[name]!=null)data[name]=s[name]
  return Object.assign(data,{definition,authorRevision,tick,at,who,learned,walk,guidedSteps,bell,desk})
}
export function validate(data){
  const fields=publicCheckpoint(data)
  if(Object.keys(data).some(k=>!Object.hasOwn(fields,k)))throw Error('Unexpected checkpoint field')
  const {definition:d,tick,at,who,learned,walk,authorRevision,guidedSteps,bell,desk}=data
  constitute(d)
  validateCharacter(data)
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
  if(desk)checkDesk(desk)
}

// Check that some legal sequence of this length can yield the public desk.
// Keep only the returned evidence window, never manufacture an event history.
// Both restore paths use this check. Expand each revision at most once and
// retain only the small public projections, never a claimant's input object.
const desks=[[{rev:0,keeper:'E',water:'E',pending:null,accounts:{Bea:null,Ren:null}}]]
function checkDesk(target){
  for(let rev=desks.length-1;rev<target.rev;rev++){
    const next=new Map()
    for(const {accounts,...desk} of desks[rev]){
      const other=x=>x==='E'?'W':'E'
      const commands=[{op:'turn',to:other(desk.water)},desk.pending?
        {op:'accept',by:desk.pending}:{op:'offer',to:other(desk.keeper)},
        ...names.flatMap(who=>[true,false].map(value=>({op:'report',who,value})))]
      for(const cmd of commands){
        const {keeper,water,pending}=change({...desk,linked:true,flowSince:0,request:'W'},{...cmd,rev})
        const reports=cmd.op==='turn'?desks[0][0].accounts:cmd.op==='report'?
          {...accounts,[cmd.who]:cmd.value}:accounts
        const state={rev:rev+1,keeper,water,pending,accounts:reports}
        next.set(JSON.stringify(state),state)
      }
    }
    desks.push([...next.values()])
  }
  const exact=(o,fields)=>!Array.isArray(o)&&Object.keys(o).length===fields.length&&
    fields.every(k=>Object.hasOwn(o,k))
  if(!exact(target,['rev','keeper','water','pending','accounts'])||
    !exact(target.accounts,names)||!desks[target.rev].some(s=>
      Object.is(s.rev,target.rev)&&s.keeper===target.keeper&&s.water===target.water&&
      s.pending===target.pending&&names.every(k=>s.accounts[k]===target.accounts[k])))
    throw Error('Invalid RIVER checkpoint')
}

// Shared by the studio file picker and CLI. Never evaluate or mount imported HTML.
export function readCheckpoint(text){
  if(typeof text!=='string'||text.length>16*1024*1024)throw Error('Expected a world file up to 16 MiB')
  const marker='<script type="application/json" id="payload">'
  const start=text.indexOf(marker)
  try{
    if(start<0)return JSON.parse(text)
    if(start!==text.lastIndexOf(marker))throw Error('Ambiguous checkpoint')
    const end=text.indexOf('</scr'+'ipt>',start)
    if(end>=0)return JSON.parse(text.slice(start+marker.length,end)).checkpoint
  }catch{}
  throw Error('Choose a saved Mojulo HTML or checkpoint JSON file')
}
