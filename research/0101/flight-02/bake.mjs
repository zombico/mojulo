import {lib} from '../fighter-02/setup.mjs'
import {writeFileSync} from 'node:fs'
const {craftPieces}=await lib('craft-shelf/craft-rig')
const {pieces,length,span,height}=craftPieces('lightSingle',{pose:{gear:0}})
const scale=Math.max(length,span,height)/32000
const art={length,span,height,scale,parts:pieces.map(({id,head:[x,y,z],soup:{pos,col}})=>{
 const Z=pos.filter((_,i)=>i%3===2)
 console.log(id,x,y,z,Math.min(...Z))
 return {id,origin:[y,-x,z],pos:Buffer.from(Int16Array.from(pos,v=>Math.round(v/scale)).buffer).toString('base64'),
 col:Buffer.from(Uint8ClampedArray.from(col,x=>Math.round(255*Math.sqrt(x))).buffer).toString('base64')}
})}
writeFileSync(process.argv[2]+'/plane.json',JSON.stringify(art))
