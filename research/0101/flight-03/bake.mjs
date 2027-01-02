import {lib} from '../fighter-02/setup.mjs'
import {fleet} from './trial.mjs'
import {writeFileSync} from 'node:fs'
const {craftPieces}=await lib('craft-shelf/craft-rig')
const {AIRFRAME}=await lib('skyscape/craft')
const models=fleet.map(craft=>{
 const {pieces,length,span,height}=craftPieces(AIRFRAME[craft],{pose:{gear:0}})
 const scale=Math.max(length,span,height)/32000
 return {craft,length,span,height,scale,parts:pieces.map(({id,head:[x,y,z],soup:{pos,col}})=>({
  id,origin:[y,-x,z],pos:Buffer.from(Int16Array.from(pos,v=>Math.round(v/scale)).buffer).toString('base64'),
  col:Buffer.from(Uint8ClampedArray.from(col,x=>Math.round(255*Math.sqrt(x))).buffer).toString('base64')
 }))}
})
writeFileSync(process.argv[2]+'/models.json',JSON.stringify(models))
