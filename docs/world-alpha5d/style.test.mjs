import test from 'node:test'
import assert from 'node:assert/strict'
import {validate,resolveStyle} from './style.mjs'
import {pose} from '../world-alpha5c/pose.mjs'
import style from './v2.json' with {type:'json'}
import first from './v1.json' with {type:'json'}
import requests from './requests.json' with {type:'json'}
import final from './final.json' with {type:'json'}
import checks from './holdout.json' with {type:'json'}

test('only bounded presentation fields are accepted',()=>{
 for(const layer of [{sun:2},{rules:[{sites:'WHLCR',prefer:'F'}]},{rules:[{actions:'-'}]},
                     {rules:[{gain:0}]},{rules:[{beats:[0]}]},{sky:'blue'},{path:false}]){
  assert.throws(()=>validate({game:layer}))
 }
 assert.throws(()=>resolveStyle(style,'other',2))
})
test('shared colour survives both contexts, with no beat-specific edits',()=>{
 const snapshot=JSON.stringify(style)
 for(const context of ['camera','game','shared']){
  const {lamps}=resolveStyle(style,context,1)
  assert.equal(lamps.WF.color,'#ff6641')
  assert.equal(lamps.PF.color,'#ffcb61')
  assert.equal(lamps['R-'],undefined)
  for(let t=2;t<=5;t++)assert.deepEqual(resolveStyle(style,context,t).lamps,lamps)
 }
 assert.equal(JSON.stringify(style),snapshot)
 assert.equal(resolveStyle(first,'game',3).lamps.PF.color,'#ff6641')
})
test('frame-local style and release',()=>{
 const s={shared:{rules:[{gain:.8}]},camera:{rules:[{sites:'W',actions:'F',beats:[2],gain:1.2}]}}
 assert.equal(resolveStyle(s,'camera',2).lamps.WF.gain,1.2)
 assert.equal(resolveStyle(s,'camera',3).lamps.WF.gain,.8)
 assert.equal(resolveStyle(s,'game',2).lamps.WF.gain,.8)
 assert.equal(resolveStyle(s,'camera',2).lamps.WG.gain,.8)
})
test('all final poses came from actual director requests',()=>{
 assert.equal(requests.length,32)
 for(const v of ['game','camera']){
  assert.deepEqual(final[v].map(p=>p.beat),[1,2,3,4,5])
  for(const p of final[v]){
   const matches=requests.filter(({query:q})=>q.view===v&&q.style===final.style&&JSON.stringify(pose(q))===JSON.stringify(pose(p)))
   assert.equal(matches.length,1)
  }
 }
 for(const c of checks)assert(!requests.some(({query:q})=>String(c.at??c.pos)===String(q.at??q.pos)))
})
