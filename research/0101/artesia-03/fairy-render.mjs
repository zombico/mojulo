import {lib} from './setup.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
const spec=JSON.parse(readFileSync('ramba-look.json')),toon={light:true}
const {heroRecord,expandLayeredManifest}=await lib('../mcp/tools/layered')
const {WORLD_KINDS}=await lib('worlds/world-kinds')
const m=expandLayeredManifest({kind:'layered',hero:heroRecord(spec),toon})
const scene=await WORLD_KINDS.layered.resolve(m,{title:'Ramba'})
const b=JSON.parse(JSON.stringify(scene.figures.body))
console.log(b.bones.length,b.figH,Object.keys(b.clips))
// The layered generator supplies float weights and dense action poses.
// Preserve corner order while converting to the same layout as the exported cast.
for(const p of b.parts)if(p && !p.wq){
 const raw=Buffer.from(p.wgt,'base64')
 const w=new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)),q=new Uint8Array(w.length)
 for(let i=0;i<w.length;i+=4){
  let best=i,sum=0
  for(let j=i;j<i+4;j++){
   q[j]=Math.min(255,Math.max(0,Math.round(w[j]*255)))
   if(q[j]>q[best])best=j
   sum+=q[j]
  }
  if(sum)q[best]=Math.max(0,Math.min(255,q[best]+255-sum))
 }
 p.wq=Buffer.from(q).toString('base64')
}
for(const [name,c] of Object.entries(b.clips)){
 if(!['idle','wave'].includes(name)||c.b.q16)continue
 const s=c.b.reduce((m,v,i)=>i%7<4?m:Math.max(m,Math.abs(v)),1e-6)/32767
 const q=Int16Array.from(c.b,(v,i)=>Math.round(v*(i%7<4?32767:1/s)))
 c.b={q16:Buffer.from(q.buffer).toString('base64'),s}
}
writeFileSync('fairy.json',JSON.stringify(b))
