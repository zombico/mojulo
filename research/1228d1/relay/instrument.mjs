import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
const load=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
export const archive=load('observations.json')
const packed=load('receivers.json')
const frames=new Map()
function bytes(id){
 if(!frames.has(id)) frames.set(id,inflateSync(Buffer.from(packed[id],'base64')))
 return frames.get(id)
}
export const instrument={
 revision:'aphelion-receiver/1',
 source:'Aphelion.html '+archive.build+' / probe.py / frozen scene RGBA',
 frame:'616 x 546, time zero, 2.12 m from relay, sanded, post-tone, before film',
 units:{pixels:'masked samples',changed:'any 8-bit RGB difference',eight:'largest channel change >= 8',peak:'8-bit channel levels',mean:'mean absolute 8-bit RGB difference'},
 assumptions:['Fixed camera per relay. No accumulation. Receiver excludes emissive rings and the floor.','Intervention changes only one local light RGB vector. Preserving component sum does not preserve perceived brightness.','Replays score captured buffers. Run probe.py for a fresh rendering.'],
 observe:({relay,phase,surface,condition})=>{
  let tag={cap:2,signal:3,body:1}[surface]
  assert([0,1,2].includes(relay)&&[0,1,2].includes(phase)&&tag)
  assert(['ready','live','linked'].includes(condition))
  // The compact record stores absolute differences from live, including zero for live.
  let a=bytes([relay,phase,'live'].join('-')),b=bytes([relay,phase,condition].join('-'))
  assert(a.length%4===0&&a.length===b.length)
  let pixels=0,changed=0,eight=0,peak=0,sum=0
  for(let p=0;p<a.length;p+=4){
   assert.equal(a[p+3],b[p+3])
   if(a[p+3]!==tag)continue
   pixels++
   let d=0
   for(let j=0;j<3;j++){let v=Math.abs(a[p+j]-b[p+j]);d=Math.max(v,d);sum+=v}
   changed+=d>0;eight+=d>=8;peak=Math.max(peak,d)
  }
  assert(pixels>0)
  return {pixels,changed,eight,peak,mean:+(sum/(3*pixels)).toFixed(3)}
 }
}
