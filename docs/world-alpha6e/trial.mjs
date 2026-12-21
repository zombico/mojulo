import {page as original,cases} from './page.mjs'
import {readFileSync} from 'node:fs'
export function page(id){
 if(id==='trial'){
  const choice=JSON.parse(readFileSync('decision.json'))
  const v=[0,1,0]
  if(choice.rail.pick!=='base')throw Error('Rail permission denied')
  for(const [key,index] of [['pool',1],['town',2]]){
   const p=choice[key].pick
   if(p==='base')continue
   if(!p.startsWith(key)||!Object.hasOwn(cases,p))throw Error('Unknown candidate')
   v[index]=cases[p][index]
  }
  cases.trial=v
  return original('trial')
 }
 if(id==='exposure'){
  return original('base').replace('c+=vec3(1.02,.50,.123)*lit','c+=vec3(1.02,.50,.123)*1.55*lit')
 }
 if(id==='unlit'){
  return original('base').replace('tone(hue,rand(.7,1.2))','tone(0x36405a,rand(.7,1.2))')
   .replace('0xff8639,s*4.1,.49','0xff8639,s*4.1,0')
 }
 return original(id)
}
