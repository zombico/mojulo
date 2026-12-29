import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {project} from '../1228b/studio.mjs'
import {inspectGame,resumeGame} from '../../world/level/entrance.mjs'
import {release} from './games.mjs'

const slot='<script type="application/json" id="mojulo-visit-data">'
function saved(html,clock,state,change={}){
  const {game,version,revision,recipe}=inspectGame(html)
  const data={kind:'mojulo.visit/1',game,version,generation:2,
    visit:{clock,rules:recipe||{hz:60},state,revision},...change}
  return html.replace(slot,()=>slot+JSON.stringify(data).replaceAll('<','\\u003c'))
}
const ward=await release('ward'),bell=await release('bell')
const state={game:{s:{p:{x:1,z:2}},clock:10,streak:[],flags:{coil:true}},time:1}
const visit=saved(ward,10,state)
assert.deepEqual(inspectGame(visit).visit,{clock:10,generation:2})
assert.equal(resumeGame(ward,visit+'<script>throw Error()</script>'),visit)
assert.throws(()=>resumeGame(bell,visit),/this game/)
assert.throws(()=>resumeGame(visit,visit),/fresh/)
assert.throws(()=>resumeGame(ward+' ',visit),/source/)
assert.throws(()=>resumeGame(ward,ward),/this game/)
assert.throws(()=>resumeGame(ward,visit+slot),/duplicate/)
assert.throws(()=>resumeGame(ward,saved(ward,10,state,{generation:0})),/generation/)
assert.throws(()=>resumeGame(ward,saved(ward,10,state,{version:2})),/version/)
assert.throws(()=>resumeGame(ward,saved(ward,11,state)),/clock/)
assert.throws(()=>resumeGame(ward,saved(ward,10,{...state,tip:'<img>'})),/Markup/)
state.game.flags.span=true
assert.throws(()=>resumeGame(ward,saved(ward,10,state)),/crossing/)

const root=mkdtempSync(join(tmpdir(),'game-')),dir=join(root,'survey')
try{
  project('new',dir,0,{})
  const first=await release('survey',dir)
  const moment=saved(first,4,{run:{time:4}})
  project('revise',dir,1,{boostSpeed:41})
  const second=await release('survey',dir)
  assert.throws(()=>resumeGame(second,moment),/revision/)
  const differentRules=moment.replace(/"boostSpeed":37/g,'"boostSpeed":41')
  assert.throws(()=>resumeGame(first,differentRules),/recipe/)
  project('restore',dir,2,1)
  const restored=await release('survey',dir)
  const result=inspectGame(resumeGame(restored,moment))
  assert.equal(result.edition,3)
  assert.equal(result.revision,inspectGame(first).revision)
  assert.deepEqual(result.visit,{clock:4,generation:2})
  assert.equal(project('inspect',dir).revision,3)
}finally{rmSync(root,{recursive:true,force:true})}
console.log('Game revision, Visit, source isolation, Survey edit and restore passed.')
