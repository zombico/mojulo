import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {stageEligible} from '../../../world/stage-node.mjs'
import {digest} from '../../../world/recipe-node.mjs'
import manifest from './workshop.json' with {type:'json'}
import chamber from '../03/chamber.json' with {type:'json'}

assert(stageEligible(manifest))
assert(stageEligible(chamber))
for(const patch of [{room:'elsewhere'},{at:[1]},{at:[0,Infinity]},{id:'bad/name'},
  {id:'steel'},{facing:'-z'},{kind:'external'},{scale:.24},{scale:4.01},{finish:'oak.png'},{url:'x'}]){
  const m=structuredClone(manifest)
  Object.assign(m.props[0],patch)
  assert.equal(stageEligible(m),false,JSON.stringify(patch))
}
assert.equal(stageEligible({...manifest,dress:true}),false)
assert.equal(stageEligible({...manifest,props:Array.from({length:25},(_,i)=>({...manifest.props[0],id:'a'+i}))}),false)
assert.equal(stageEligible({...manifest,props:null}),false)
const dir=process.argv[2]??new URL('.',import.meta.url).pathname
const read=name=>JSON.parse(readFileSync(join(dir,name+'.json')))
const {fit,rejected,original,finished,player}=read('run')
assert.deepEqual(fit.issues,[])
assert.equal(fit.bounds[0].max[2],1.05)
assert.equal(fit.bounds[1].max[0],5.975)
assert.equal(rejected.length,3)
assert.equal(original.digest,digest(manifest))
assert.equal(original.ref,player.ref)
const edited=structuredClone(manifest)
edited.props[0].finish='oak'
edited.props[1].finish='steel'
assert.equal(digest(edited),finished.digest)
assert.equal(finished.digest,player.digest)
assert.equal(player.bodies,1)
assert.equal(player.choices,3)
const results=read('offline')
assert.deepEqual(results.preservation,{changed:0,maxChannel:0})
assert.equal(results.pixels.oak.material,'value:wood-oak')
assert.equal(results.pixels.drawers.material,'value:slate')
for(const prop of player.props){
  const p=results.pixels[prop.id]
  assert.equal(p.group,'stage:prop:'+prop.id)
  assert.deepEqual(p.cca.prop,{...prop,ref:player.ref,recipe:player.digest})
  const {min,max}=fit.bounds.find(b=>b.id===prop.id)
  assert(p.point.every((v,i)=>min[i]-.001<=v&&v<=max[i]+.001))
}
assert(!results.pixels.wall.cca.prop)
const [moved,blue,reopened]=results.bench
edited.lights[0].color='#428fff'
assert.equal(blue.cca.prop.recipe,digest(edited))
assert.equal(moved.cca.prop.recipe,player.digest)
assert.deepEqual(moved.cca.cell,blue.cca.cell)
assert.notDeepEqual(moved.rgba,blue.rgba)
assert.deepEqual(blue,reopened)
assert.equal(results.relightPoseBytes,0)
assert.equal(results.restored.changed,0)
for(const field of ['finishes','turn','key','fill'])assert(results[field].changed>500)
console.log('PASS resident stage limits, fit, recipe revisions, screen hits, turn and reopen')
