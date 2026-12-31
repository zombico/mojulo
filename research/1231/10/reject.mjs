import assert from 'node:assert/strict'
import {stageStats,prepareStage} from '../../../world/stage-node.mjs'
import {digest} from '../../../world/recipe-node.mjs'
import manifest from './workshop.json' with {type:'json'}
const invalid=structuredClone(manifest)
Object.assign(invalid.props[1],{scale:1,at:[4.95,4.7]})
const cache={}
assert.throws(()=>prepareStage({kind:'stage',digest:digest(invalid),manifest:invalid},cache),
  /steel overlaps wall by 200 mm, steel overlaps ceiling by 100 mm, steel overlaps oak by 150 mm/)
assert.deepEqual(cache,{})
assert.equal(stageStats().compiled,0)
console.log('PASS rejected overlap before a stage page entered the cache')
