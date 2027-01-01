import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {load} from '../board-strategy/load.mjs'
const {interfaceStudy,interfaceCard}=await load('../playscape/ui/interface-study')
const {IDIOMS,THEME_IDS}=await load('../../mana-ui/index')
const {discernIntent}=await load('../../mcp/intention')
const {meetPractice}=await load('../contest/practice-meet')

const mode=q=>discernIntent(q).mode
for(const q of ['Design a pause menu for my track meet.', 'Make a HUD for my board game.', 'Rehearse a combat forecast.'])
  assert.equal(mode(q),'interface',q)
for(const q of ['Make a track meet with hurdles.', 'Make a board game with a HUD.', 'Create a manual for my board game.', 'Explain my HUD.', 'Make a HUD. No changes.'])
  assert.notEqual(mode(q),'interface',q)
assert.equal(discernIntent('Make a HUD without simulation.').rehearse,false)
const index=interfaceCard('game-interface')
const totals={hud:0,screen:0}
const stays=[]
for(const [id,part] of Object.entries(IDIOMS)){
  totals[part.kind]++
  assert.ok(index.body.includes(id))
  assert.deepEqual(interfaceCard('ui-idiom-'+id).example.props,part.example)
  const {report}=interfaceStudy({parts:[id],press:['down','right','back']})
  assert.deepEqual(report.missing,[],id)
  if(part.kind==='hud') assert.equal(report.trace[0].focusables,0,id)
  else if(report.trace.at(-1).screen) stays.push(id)
}
assert.deepEqual(stays.sort(),['choice-prompt','loading-screen'])
const parts=['vitals',{use:'pause-menu',props:{title:{word:'rest'},items:[
  {label:'Wait',then:{emit:'wait'}},{label:'Lantern',disabled:true,why:'Needs two wax',then:{emit:'buy'}},
  {label:'Leave',then:{emit:'leave'}}]}}]
const opts={parts,press:['down','accept','down','accept'],languages:{en:{rest:'Rest'},fr:{rest:'Repos'}}}
const expected=interfaceStudy(opts)
assert.deepEqual(expected.report.effects.map(x=>x.effect),[{emit:'leave'}])
assert.equal(expected.report.effects[0].from.seat,0)
assert.equal(expected.html,interfaceStudy(opts).html)
for(const theme of THEME_IDS) {
  const {report,html}=interfaceStudy({...opts,theme,language:'fr'})
  assert.deepEqual(report.effects,expected.report.effects)
  assert.deepEqual(report.trace,expected.report.trace)
  assert.deepEqual(report.reads,expected.report.reads)
  assert.notEqual(html,expected.html)
}
const source={player:{name:'Eve',hp:9}}
const {report}=interfaceStudy({parts:['vitals'],state:source})
assert.ok(report.missing.includes('player.hpMax'))
assert.equal(report.source,'supplied')
assert.deepEqual(source,{player:{name:'Eve',hp:9}})
assert.throws(()=>interfaceStudy({parts:['score-bug'],broadcast:true}),/broadcast/)
for(const bad of [{parts:['pause-menu','table-results']},{parts:['vitals','vitals']},{parts:['not-a-part']},
  {parts:[{use:'pause-menu',props:{style:'red'}}]},{parts:['vitals'],theme:'bogus'},
  {parts:['vitals'],press:['buy']},{parts:['vitals'],press:Array(25).fill('up')},{parts:['vitals'],state:null}])
  assert.throws(()=>interfaceStudy(bad))
if(process.argv[2]){
  mkdirSync(process.argv[2],{recursive:true})
  writeFileSync(process.argv[2]+'/heat8.html',meetPractice({event:'sprint',lanes:8,seed:68}).html)
}
console.log('PASS ·',totals,'all bindings present ·',THEME_IDS.length,'themes · disabled actions, mandatory choices, attribution and coverage')
