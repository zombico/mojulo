import {auditLayered} from '@/lib/graph/polygonizer/station-loft.js'
import {heroRecord,expandLayeredManifest} from '@/lib/mcp/tools/layered.js'
import {compileLayered} from '@/lib/graph/polygonizer/station-loft.js'
import {poseLayered} from '@/lib/graph/polygonizer/hero-gesture.js'
import {layeredShadingNormals} from '@/lib/graph/polygonizer/station-loft-shade.js'
import {heroShade} from '@/lib/graph/polygonizer/tiered-form.js'
import {gzipSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'
import {readFileSync} from 'node:fs'
import {fit} from './neckfit.mjs'
const data=Array.from({length:8},()=>[])
for(const [idx,c] of ['female','male'].entries()) for(let test of [0,1]){
const hero=heroRecord({cast:c,head:'anime',animeStyle:'modern-anime',look:c==='male'?'lead':'heroine',hair:'none',outfit:{type:'outfit',style:'casual',laws:20},palette:{Top:'#48718c'}})
const {recipe:r}=expandLayeredManifest({kind:'layered',hero}), shade=heroShade(hero)
if(test)fit(r.parts)
const m=compileLayered(r)
console.log(c,test,Object.entries(auditLayered(m)).filter(([,a])=>!a.pass).map(([k])=>k))
let z=c==='male'?1.51:1.4
for(const [j,pose] of [{},{neck:{yaw:7},head:{yaw:12,pitch:6},shR:{yaw:-45,pitch:18,roll:10}}].entries()){
const {mesh}=poseLayered(m,r,pose),norm=layeredShadingNormals(mesh,r,shade)
for(let bare of [0,1]){
let vertices=[]
mesh.faces.forEach((tri,i)=>{
let name=mesh.provenance[tri[0]].part
if(bare&&r.parts[name]?.garment)return
let color=bare?0xa2afb7:parseInt((r.palette[mesh.groups[i]]||'#999999').slice(1),16)
if(!tri.some(v=>Math.abs(mesh.vertices[v][2]-z)<.255))return
tri.forEach((v,k)=>vertices.push(...mesh.vertices[v].map((x,a)=>Math.round(10000*(a===2?x-z:x))),...norm[i][k].map(x=>Math.round(10000*x)),color>>16,(color>>8)&255,color&255))
})
data[idx*4+(1-bare)*2+j][test]=gzipSync(Buffer.from(new Int16Array(vertices).buffer)).toString('base64')
}
}
}
writeFileSync('Neck.html',readFileSync(new URL('./viewer.html',import.meta.url),'utf8').replace('__DATA__',JSON.stringify(data)))
