import {lib} from '../fighter-02/setup.mjs'
import {worlds} from './trial.mjs'
import {writeFileSync} from 'node:fs'
const {craftPieces}=await lib('craft-shelf/craft-rig')
const art={}
for(const {frame} of Object.values(worlds).flatMap(w=>w.craft)){
 const {pieces,length,span,height}=craftPieces(frame)
 const p=pieces.flatMap(o=>o.soup.pos),c=pieces.flatMap(o=>o.soup.col)
 const scale=Math.max(length,span,height)/32000
 console.log(frame,p.length,length,span,height,scale,p.slice(0,3),c.slice(0,3))
 let start=0
 const moving=[]
 for(const {soup,id,head:[x,y,z]} of pieces){
  if(id.startsWith('prop'))moving.push({start,count:soup.pos.length/3,origin:[y,-x,z-height/2]})
  if(id.startsWith('drive'))moving.push({drive:[Math.min(...soup.pos.filter((_,i)=>i%3===1))-.03,-x,z-height/2]})
  start+=soup.pos.length/3
 }
 art[frame]={length,span,height,scale,moving,
  pos:Buffer.from(Int16Array.from(p,x=>Math.round(x/scale)).buffer).toString('base64'),
  col:Buffer.from(Uint8ClampedArray.from(c,x=>Math.round(255*Math.sqrt(x))).buffer).toString('base64')}
}
writeFileSync(process.argv[2]+'/craft.json',JSON.stringify(art))
