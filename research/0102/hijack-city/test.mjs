// Run after build.py. Compare the live Prime modules with the standalone games.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {nightGame} from './hc16/night/play.mjs'
import {bellwater} from './hc17/src/bellwater.mjs'
import {makeDistrict} from '../../../control/lib/city/district.mjs'

if (!process.argv[2]) throw Error('Pass the build output directory')
const standalone = await import(pathToFileURL(resolve(process.argv[2], 'hc16/night/play.mjs')))
function tour(start){
 const states=[]
 let g=start()
 function play(role,i){
   g.role=role
   const route=g.town.path(g.at,i)
   assert(route);g.at=i
   assert(g.job.act(i))
   states.push([g.save(),g.jobs.post.pay,g.jobs.press.pay])
   g=start(g.save())
 }
 play('post',25);play('press',20);play('post',20);play('press',8);play('press',33);play('post',10)
 assert(g.won&&g.jobs.post.pay===30&&g.jobs.press.pay===45)
 return states
}
assert.deepEqual(tour(nightGame),tour(standalone.nightGame))
console.log('Prime and HC16 matched on six actions, reopens and pay.')

const checkpoint=JSON.parse(readFileSync(new URL('./hc17/Bellwater-North-Pier.json',import.meta.url)))
const town=makeDistrict(bellwater())
assert.deepEqual(town.open(checkpoint).save(),checkpoint)
assert.deepEqual(town.roles,[])
assert.throws(()=>town.open({...checkpoint,jobs:{post:{delivered:1}}}))
console.log('Prime resumed Bellwater and rejected a foreign job record.')
