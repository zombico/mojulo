import fs from 'node:fs'
import * as T from './base/three.core.min.js'
const src=fs.readFileSync(new URL('./base/world.mjs',import.meta.url),'utf8').replace(/^import .*?;/,'').split('\nshelterBench()')[0]
if(src.includes('export {'))throw Error('source boundary')
const factory=new Function('T',src+`
return {triangles,tones,shelterBench,box,beam,rod,quad,obstacle}
`)(T)
export const base=factory.tones.length
export function make(parts,keep=true){
 const {triangles,tones,shelterBench}=factory
 triangles.length=base*9;tones.length=base
 if(keep)shelterBench()
 for(let build of parts)build(factory)
 if(triangles.length!==tones.length*9||!triangles.slice(base*9).every(Number.isFinite))throw Error('malformed')
 return {t:triangles,c:tones}
}
export function patch({t,c}){
 return {t:t.slice(base*9),c:c.slice(base)}
}
