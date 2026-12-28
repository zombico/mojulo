import {worlds,input} from '../model.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=s=>readFileSync(new URL('../'+s,import.meta.url),'utf8')
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const old=read('after/world.mjs'),gift=read('after/answer.mjs')
assert.equal(read('orig/answer.mjs'),old)
const altered=old.replace('height += lift','height += 0.5 * lift')
assert.notEqual(old,altered)
const {pond:half}=await import(url(gift.replace('./world.mjs',url(altered))))
const {pond:cold}=await import(url(gift.replace('./world.mjs',url(old))))
const {pads,stones,speed,reach}=input
const direct=p=>Math.hypot(p.x-stones[0].x,p.y-stones[0].y)<=reach
let samples=0,active=0,post=0
for(let j=0;j<161;j++){
 const t=j/30,frame={...input,t},a=worlds[2](frame),b=half(frame),c=cold(JSON.parse(JSON.stringify(frame)))
 assert.deepEqual(a.lit,b.lit);assert.deepEqual(a.rings,b.rings)
 assert.deepEqual(a.lit,c.lit);assert.deepEqual(a.rings,c.rings)
 for(let p of pads){
  const y=a.rise(p.x,p.y)
  assert.equal(y,c.rise(p.x,p.y))
  assert(Math.abs(y*.5-b.rise(p.x,p.y))<1e-10)
  samples++
  if(Math.abs(y)>1e-9){active++;if(!direct(p))post++}
 }
}
let relays=[3.25,3].map(reach=>({reach,lit:worlds[2]({...input,t:7,reach}).lit.filter(a=>a!==null).length}))
console.log(JSON.stringify({direct:pads.filter(direct).length,relays,samples,active,beyondDirect:post},null,2))
