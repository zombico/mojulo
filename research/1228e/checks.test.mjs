import assert from 'node:assert/strict'
import {catalog,select,blockedBy} from './checks.mjs'
import {worldSuites} from '../../world/suites.mjs'
const ids=options=>select(options).map(c=>c.id)
assert.equal(catalog.length,new Set(catalog.map(c=>c.id)).size)
for(const [i,c] of catalog.entries()){
  for(const dep of c.needs)assert(catalog.slice(0,i).some(d=>d.id===dep))
}
assert.equal(ids().includes('chromium'),false)
assert.deepEqual(ids({files:[]}),[])
const changed=path=>ids({files:[path]})
assert(changed('research/1228b/src/main.js').includes('clock'))
assert(!changed('research/1228b/src/main.js').includes('world/creator'))
assert(changed('control/lib/world/catalogue.mjs').includes('control'))
assert(changed('packages/world-runtime/pack.mjs').includes('world/browser/standalone'))
assert(changed('packages/world-runtime/pack.mjs').includes('preservation'))
assert.deepEqual(changed('unknown.mjs'),ids({full:true}))
for(const path of worldSuites({control:true}))assert(select({full:true}).some(c=>c.path===path+'.mjs'))
assert.deepEqual(ids({files:[],chromium:true}),['routing','calibrate','chromium','harbour-browser'])
const status=new Map([['calibrate','failed']])
const blockers=id=>blockedBy(catalog.find(c=>c.id===id),status)
assert.deepEqual(blockers('clock'),['calibrate'])
assert.deepEqual(blockers('matrix'),['calibrate','clock'])
assert.deepEqual(blockers('harbour'),[])
assert.equal(catalog.find(c=>c.id==='adapt').evidence,'archive')
assert.equal(catalog.find(c=>c.id==='matrix').evidence,'mixed')
console.log('PASS verification routing and prerequisites')
