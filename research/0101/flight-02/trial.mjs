import {lib} from '../fighter-02/setup.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
export const {approachField,approach,approachSource}=await lib('skyscape/crosswind')
export const fields=[{speed:0},{speed:6},{from:180,speed:6},{from:20,speed:5,gust:4}].map(approachField)
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 for(const file of process.argv.slice(2)){
  const {play}=(await import(pathToFileURL(resolve(file)))).default
  for(const field of fields.slice(0,2)){
   const {inputs,...r}=approach.run(field,play)
   console.log(file,field.air.speed,JSON.stringify(r,(_,v)=>typeof v==='number'?+v.toFixed(3):v))
  }
 }
}
