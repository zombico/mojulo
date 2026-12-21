import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sense,wake} from './select.mjs'
import results from './results.json' with {type:'json'}

test('a change of beat wakes the viewer even in silence',()=>{
 const n={beat:0,heading:0,visible:[],fringe:[]}
 const a=sense(n,{})
 assert.equal(wake(a,a),null)
 assert.equal(wake({...a,beat:1},a),'New beat')
 assert.equal(wake({...a,heading:1},a),'Turn')
})
test('a nearby festival halo can enter before the centre',()=>{
 const view={beat:1,heading:0,visible:[],fringe:['Q']}
 const lamp=sense(view,{Q:['FT','none','F']})
 const dim=sense(view,{Q:['FT','none','T']})
 assert.equal(wake(lamp,dim),null)
 assert.equal(wake(lamp,dim,true),'Nearby lantern at edge')
 assert.equal(wake(dim,lamp,true),null)
})
test('passage survives independent of optional lamp',()=>{
 const v={beat:0,heading:0,visible:['W']}
 const a=sense(v,{W:['FG','required','G']})
 assert.equal(wake(a,{...a,passage:''}),'Passage in view changed')
})
test('paired replay includes the measured peak missed by the original policy',()=>{
 const {peak,shots,diff}=results
 assert.equal(peak,diff.indexOf(Math.max(...diff)))
 assert.ok(!shots.selected.show[peak]&&!shots.selected.draft[peak])
 assert.ok(shots.paired.show[peak]&&shots.paired.draft[peak])
 const union=new Set([...Object.keys(shots.edges.show),...Object.keys(shots.edges.draft)])
 for(const m of ['show','draft'])assert.deepEqual(new Set(Object.keys(shots.paired[m])),union)
})
