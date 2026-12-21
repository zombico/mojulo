import {readFileSync} from 'node:fs'
import {page as original,source as previous} from '../world-alpha6/page.mjs'
export const source=name=>readFileSync(new URL(name,import.meta.url),'utf8')
// Keep the capture protocol, renderer dimensions, terrain tests and camera fixed.
export function page(picks=['primitives','railway','station']){
 let html=original(2)
 for(const name of picks){
  const file=name+'.js',old=previous(file)
  if(!html.includes(old))throw Error('Missing module '+file)
  html=html.replace(old,()=>source(file))
 }
 return html
}
