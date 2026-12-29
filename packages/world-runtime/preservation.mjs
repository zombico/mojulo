// Independent review of the research inputs in the release. Never copy this
// file, the maintainer history or the audit vocabulary into a player.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

// Package root files have different source names. Keep the census and staging in sync.
export const entries={'index.mjs':'index.mjs','README.md':'USAGE.md','package.json':'package.template.json'}

const lab='research/1228d1/robotics/01/'
const files=(dir,names)=>names.split(' ').map(name=>'research/'+dir+'/'+name+'.mjs')
const modules=[
  'research/cascade/violet.mjs','research/cascade/start/settlement.json',
  'research/pcb-integration-01/site.mjs',
  ...files('rendering-24a','harbour kit/engine kit/contracts kit/rill'),
  ...files('1228e/character','identity/project identity/character action/measure action/observe origin/steps origin/passage origin/memory origin/inherit shared/config shared/cast shared/attachments shared/anatomy'),
  ...files('1228d1/groundfall','waist step shape performance join ground foot cases band axes'),
  ...files('1228d1/science','worlds investigate hydro bridge'),
  'research/1228d1/aqueduct/section.mjs',lab+'world.mjs'
]
// Inputs without a static import. Keep the consumer explicit, including the
// source and lock files used to validate instrument revisions on replay.
export const reads={
  'world/render/stillwater.mjs':['research/rendering-24a/bake.mjs'],
  'research/1228d1/science/worlds.mjs':['research/town-harvest/plan.json','research/town-harvest/probes.json'],
  'world/robot-instrument.mjs':[
    ...['bench.mjs','field.md','protocol.json','lock.txt','before.sha256','after.sha256'].map(name=>lab+name),
    ...['before','after'].flatMap(phase=>['a','b','c'].map(id=>lab+phase+'/'+id+'/design.js'))
  ]
}
// The dashboard lives in a separate archive. Its viewport process preloads
// this file from the runtime before launching the browser builder.
export const studioPreload='research/rendering-24a/guard.mjs'
export const reviewed=[...modules,...Object.values(reads).flat(),studioPreload]

export function checkInputs(paths){
  const actual=new Set(paths.filter(p=>p.startsWith('research/')))
  for(const p of actual)if(!reviewed.includes(p))throw Error('Unreviewed research input '+p)
  for(const p of reviewed)if(!actual.has(p))throw Error('Missing runtime input '+p)
}

// A transfer of duty, an in-world chest and legacy field names are valid.
// Scan Mojulo's own distribution only, never a creator's world or save.
const ceremony=/\b(?:second audience|wheel[- ]turning seal|dedication of merit|we offer this|our offerings?|personal offerings?|invocation to|namo)\b/i
const headings=/^\s*#{1,6}\s+(?:offerings?|invocations?|dedications?|stand)(?:\s|$)|\bofferings\b/im
const vocabulary=/\b(?:star platinum|mahoraga|zawarudo|benevolent shrine|skandha|world as guru|humanji|yoniso|manufactured ignorance|sati|indra|bifrost|kar)\b|\bStand (?:abilities|capabilities)/i
export function checkText(path,text,publicText=false){
  const visible=/\.m?js$/.test(path)?text.replace(/^\s*import .*$/gm,''):text
  const hit=ceremony.exec(text) || (publicText && (headings.exec(visible)||vocabulary.exec(visible)))
  if(hit)throw Error('Review release language in '+path+' ('+hit[0].trim()+')')
}

export function checkRelease(dir,paths){
  checkInputs(paths)
  for(const path of paths){
    const visible=/\.(md|html)$|^control\/lib\/world\/|^world\/(cli|browser\/client)\.mjs$/.test(path)
    checkText(path,readFileSync(join(dir,path),'utf8'),visible)
  }
}
