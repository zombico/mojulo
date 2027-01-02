import {lib} from '../fighter-02/setup.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
export const {handlingCraft,rehearsal,rehearsalSource}=await lib('skyscape/flight-rehearsal')
export const {worlds}=await lib("skyscape/flight-study")
export function exercise(realm,i,change=false){
 const {pos,speed,targets,craft}=worlds[realm]
 return {pos,speed,targets:targets.map(([x,y,z,r],j)=>[x,change&&j?-y:y,z,r]),craft:handlingCraft(craft[i])}
}
export function run(realm,p,i=p.craft,change=false,fixed){
 const r=rehearsal.fly(exercise(realm,i,change),p.play,fixed)
 return {...r,success:r.finish&&!!p.goal(r)}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 for(const file of process.argv.slice(2)){
  const pilots=(await import(pathToFileURL(resolve(file)))).default
  for(const realm of Object.keys(worlds))for(let i=0;i<3;i++){
   const {inputs,splits,...r}=run(realm,pilots[realm],i)
   console.log(realm,i,JSON.stringify(r,(_,v)=>typeof v==='number'?+v.toFixed(3):v))
  }
 }
}
