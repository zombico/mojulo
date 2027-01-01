// Run in a separate process for each source tree so @/ aliases cannot cross builds.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {play} from './play.mjs'

const [control,out]=process.argv.slice(2)
const root=pathToFileURL(control+'/')
registerHooks({resolve(id,context,next){
  if(id.startsWith('@/'))id=new URL(id.slice(2),root).href
  try{return next(id,context)}catch(e){
    if(e.code!=='ERR_MODULE_NOT_FOUND'||!(/^(file:|\.)/.test(id))||id.endsWith('.js'))throw e
    return next(id+'.js',context)
  }
}})
const load=id=>import(new URL('lib/graph/'+id+'.js',root))
const {RAILS,nearestRails}=await load('gameworld/rails')
const {QUICK_GOALS,quickWorld}=await load('gameworld/quick')
const {POLES}=await load('gameworld/feel/cards')
const {feelRule}=await load('gameworld/feel/lower')
const {IDIOMS}=await load('gameworld/actions')
const {LEVEL_KINDS}=await load('gameworld/level-kinds')
const {MECHANIC_KINDS}=await load('game/mechanics')
const {KIT_IDS}=await load('game/kits')
const {IDIOM_KINDS}=await load('worlds/game-idioms')
const {EMISSION_OPT_IN}=await load('worlds/controllable/compose')
const {getMechanicVocabCatalog}=await load('game/mechanic-cards/loader')
const {getKitVocabCatalog}=await load('game/kit-cards/loader')
const {getIdiomVocabCatalog}=await load('game/idiom-cards/loader')
function coverage(ids,catalog,prefix=''){
  const missing=ids.filter(id=>!catalog.has(prefix+id))
  assert.deepEqual(missing,[],[...catalog.keys()].slice(0,6).join(' '))
  return ids
}
const {SCHEME_IDS}=await load('controls/schemes')
const groups={schemes:SCHEME_IDS,rails:Object.keys(RAILS),quick:Object.keys(QUICK_GOALS),presets:Object.keys(POLES),
  actionFamilies:Object.keys(IDIOMS),mechanics:coverage(MECHANIC_KINDS,getMechanicVocabCatalog()),
  kits:coverage(KIT_IDS,getKitVocabCatalog()),events:coverage(IDIOM_KINDS,getIdiomVocabCatalog(),'idiom-'),
  optionalBuilders:Object.keys(EMISSION_OPT_IN)}
const routes={}
for(const [id,{handles:h,sizes,level1}] of Object.entries(RAILS)){
  if(h.pole)assert.ok(POLES[h.pole]&&feelRule(h.pole),id)
  for(const g of h.quick??[])assert.ok(QUICK_GOALS[g],g)
  routes[id]={sizes,preset:h.pole,quick:h.quick,level1}
}
const levels=Object.values(LEVEL_KINDS).flat().reduce((a,k)=>({...a,[k.status]:(a[k.status]??0)+1}),{})
// The input is deliberately minimal. Record when a creator must specify more.
const quick={}
for(const goal of groups.quick){
  try{
    const book=quickWorld({quick:{goal},id:'first',name:'First',seed:1})
    quick[goal]={fields:Object.keys(book).sort(),goal:book.quick?.goal}
  }catch(e){quick[goal]={error:e.message}}
}
for(const [goal,extra] of [['tabletop',{game:'chess'}],['contest',{sport:'tennis'}]]){
  assert.ok(quick[goal].error)
  const chosen=quickWorld({quick:{goal,...extra},id:'first',name:'First',seed:1})
  assert.equal(chosen.quick.goal,goal)
  quick[goal].withChoice=extra
}
const asks=[
  'Make a third-person action game with a sword and a dodge roll.',
  'Make an action RPG with a sword and a dodge roll.',
  'Make a platformer where I jump over pits and collect coins.',
  'Sneak past the guards and reach the exit without being seen.',
  'Make a racing game with three laps and checkpoints.',
  'Grow crops on a farm and sell them at the market.',
  'Make a rhythm game where I tap to the beat.',
  'Fight waves of enemies in an arena and restart when I die.'
]
const orientation=process.argv.includes('--cube')?(await import(new URL('lib/mcp/virtual-cube.js',root))).cubeOrientation:null
const suggestions=asks.map(ask=>({ask,rails:nearestRails(ask).map(r=>r.id),
  ...(orientation?{study:orientation(ask).match(/Optional study · ([^ ]+)/)?.[1]??null}:{})}))
const samples=await play(load,control)
writeFileSync(out,JSON.stringify({groups,levels,routes,quick,suggestions,samples},null,2)+'\n')
