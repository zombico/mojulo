import {readFileSync,writeFileSync} from 'node:fs'
import {buildSky} from '../world-alpha2/sky.mjs'
import {observe,cloth} from '../world-alpha2/live.mjs'
import {bays} from '../world-alpha1/design.mjs'
import assert from 'node:assert/strict'

const live = observe(await buildSky())
const goals = [1.2,1.8,2.4]
const {pools,joint} = live.rain.space(goals)
let best = Infinity, row, lane = 0, winner
for(const a of pools[0]) for(const b of pools[1]) for(const c of pools[2]) {
  const trial=[a,b,c], score=trial.reduce((s,x,i)=>s+(x.area-goals[i])**2,0)
  if(joint(trial) && score<best) { best=score; row=trial; winner=lane }
  lane++
}
assert.equal(winner,4200)
const read = name=>readFileSync(new URL('../cosmos-composition/sky/s19/'+name,import.meta.url),'utf8')
const three=new URL('../../control/public/vendor/three/three.core.min.js',import.meta.url)
const shape=read('shape.js').replace('tones.push(t)','tones.push(t);tags.push(group)')
const src=[
  'import * as T from '+JSON.stringify(three.href)+';const tags=[],audit=true,plan='+read('Bellwater.json')+';',
  shape,read('sculpt.js'),read('world.js'),'export {triangles,tones,tags,quad,unit,cross,sub}'
].join('\n')
const {triangles,tones,tags,quad,unit,cross,sub}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
row.forEach((s,i)=>cloth(i,s).forEach(({corners})=>{quad(...corners);tags.fill(bays[i],-2)}))
assert.equal(tags.length,triangles.length/9)
writeFileSync('geometry.bin',Buffer.from(new Float32Array(triangles).buffer))
writeFileSync('tags.json',JSON.stringify([...new Set(tags)]))
const ids=[...new Set(tags)]
writeFileSync('faces.bin',Buffer.from(new Float32Array(tags.flatMap((t,i)=>[ids.indexOf(t),tones[i]])).buffer))
console.log(tags.length,ids)
