import {page as parent} from '../world-alpha6c/page.mjs'
import {readFileSync} from 'node:fs'
export const source=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const original=()=>parent('F',JSON.parse(source('../world-alpha6c/attention.json')))
export function page(id){
 let html=original()
 function patch(before,after){
  if(html.split(before).length!==2)throw Error('6C source changed: '+before)
  html=html.replace(before,()=>after)
 }
 if(id==='base')return html
 const v=cases[id]
 if(!v)throw Error(id)
 const [rail,pool,town]=v
 if(rail){
  // Outboard test only. Keep the left head, fasteners and ties fixed.
  patch('rail(d)+side*.745','rail(d)+side*.745+(side===1?('+rail+'):0)')
 }
 if(pool!==1){
  const q='vec3(1.46,1.25,1.99)'
  // Change both the illumination and its corresponding shadow subtraction.
  if(html.split(q).length!==3)throw Error('Expected matching light and shadow')
  html=html.replaceAll(q,'vec3('+(1.46*pool).toFixed(4)+',1.25,'+(1.99*pool).toFixed(4)+')')
 }
 if(town){
  // Translate the entire far settlement terrace with its houses and lights.
  patch('1.72+(584-base(u)-t*13-dy)*d/1120','1.72+(584-base(u)-t*13-dy)*d/1120-(bandId===0?('+town+'):0)')
 }
 return html
}
export const cases={
 railSmall:[.05,1,0],railLarge:[.10,1,0],railReverse:[-.10,1,0],
 poolSmall:[0,1.2,0],poolLarge:[0,1.45,0],poolReverse:[0,.75,0],
 townSmall:[0,1,3],townLarge:[0,1,6],townReverse:[0,1,-6]
}
