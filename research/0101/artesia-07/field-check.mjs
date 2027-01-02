// Exercise the same helper sources that the offline build embeds.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {start7,tick7,onTower} from './crossing.mjs'
import {bendTable} from './stem.mjs'
const input=p=>readFileSync(p,'utf8')
const src=input('grass-contact.mjs').replaceAll('export ','')+'\n'+input('meadow.js')
const prints=Function('onTower',src+'\nreturn footprint7()')(onTower)
const {data,NR,NS,NB}=bendTable()
for(let b=0;b<NB;b++)for(let j=0;j<NS;j++){
 const base=2*((b*NS+j)*NR)
 for(let i=0;i<NR;i++){
  const dx=data[base+i*2],dy=data[base+i*2+1]
  assert(Number.isFinite(dx)&&Number.isFinite(dy))
  if(j===0||i===0){assert(Math.abs(dx)<1e-6);assert(Math.abs(dy)<1e-6)}
 }
}
const high=((8*NS+NS-1)*NR+NR-1)*2
assert(data[high]>.6&&data[high+1]<-.4)
const {Meadow,...prior}=JSON.parse(input('runs.json'))
assert.equal(createHash('sha256').update(JSON.stringify(prior)).digest('hex'),'f6a79a1227501fcfdb1e1c6b0aac984da335546d2ba8a122a25d763b597280ae')
let s=start7(),hit=null,ring=0
for(const i of Meadow.steps){
 const vy=s.vy;tick7(s,i);prints.step(s,vy)
 if(s.t===98){
  const [v]=prints.bed.at(s.x,s.z)
  assert(v>.86)
  const buf=new Uint8Array(prints.bed.N**2*4)
  prints.bed.pack(buf);assert(buf.some((b,i)=>i%4===0&&b>220))
 }
 const first=prints.bed.ringing(s.t/60)[0]
 if(!hit&&first)hit=[...first]
 if(hit&&Math.abs(s.t/60-hit[2]-.25)<.001){
  const [x,y]=hit
  ring=Math.hypot(...prints.bed.ringAt(x+1.5,y,s.t/60))
 }
}
assert(s.lit&&!s.rescues);assert(hit&&hit[3]>.3);assert(ring>.5)
prints.reset();const bed=prints.bed
bed.stamp(.1,.1,.7,1,0,1);assert.equal(bed.at(.1,.1)[0],1)
bed.follow(.6,.7);bed.recover(1.55);assert(Math.abs(bed.at(.1,.1)[0]-.5)<1e-5)
bed.follow(33,0);assert.equal(bed.at(.1,.1)[0],0)
console.log('3.3 table',NR,NS,NB,'roots and zero load stationary, tip bends and falls.')
console.log('Four original recordings unchanged. Meadow',s.t,'ticks, impact tick',Math.round(hit[2]*60),'ring at 1.5m after 250ms',ring.toFixed(3))
console.log('Footprint encoding, 1.55s half-life, scroll and eviction passed.')
