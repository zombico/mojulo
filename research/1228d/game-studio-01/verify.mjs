import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import study from './study.json' with {type:'json'}
import {sneakRoutes,sees,SNEAK_STANCES} from '../../../control/lib/graph/gameworld/stealth-routes.js'
import {checkpoint,heights} from './checkpoint.mjs'
import {check,atlas} from './routes.mjs'

assert.deepEqual(study.lanes,heights.map(h=>checkpoint(sneakRoutes,h)))
for(const l of study.lanes){
 assert.equal(l.seen.by,'post')
 for(const [x,y,t,stance] of l.path){
  assert.equal(sees({id:'post',at:[5.5,20],heading:-Math.PI/2,cone:1.2,range:14,hear:0},[x,y],
   SNEAK_STANCES[stance].eye,t,[{min:[2.4,5,0],max:[2.8,24,l.h]}]),false)
 }
}
const a=atlas(study)
assert.deepEqual([a.city.regions.length,a.city.edges.length,a.blocks.length,a.total],[16,24,176,112])
assert.deepEqual(a.city.laws.filter(l=>!l.holds),[])
assert.deepEqual(a.options.map(x=>x.opens),[[null,408,485],[null,408,485],[272,408,485],[266,408,485]])
assert.deepEqual(study.castle.map(x=>x.reached),[64,6])
assert.deepEqual(study.fortress.map(x=>x.path.length),[3,2,2,3])
const scores=check(study)
assert.equal(scores.length,1084)
console.log('PASS · 4 checkpoint replays, 112 simple paths, 1,084 time and cover combinations')
if(process.argv[2]){
 const tpl=readFileSync(new URL('crossing.html.in',import.meta.url),'utf8')
 assert.equal(tpl.split('__DATA__').length,2)
 writeFileSync(process.argv[2],tpl.replace('__DATA__',()=>JSON.stringify(a).replaceAll('<','\\u003c')),{flag:'wx'})
}
