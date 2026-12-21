import {page as parent} from '../world-alpha6c/page.mjs'
import {readFileSync} from 'node:fs'
export const source=name=>readFileSync(new URL(name,import.meta.url),'utf8')
function change(s,a,b){
 if(s.split(a).length!==2)throw Error('Parent changed: '+a)
 return s.replace(a,()=>b)
}
export function page(id,scores){
 let html=parent('F',scores)
 if(id==='F')return html
 if(id!=='G'||!html.includes("function course(i,j,c)"))throw Error('Invalid probe')
 html=change(html,'function course(i,j,c){',source('material.js')+'\nfunction course(i,j,c){')
 html=change(html,'const lo=y-.138,hi=y+.138','const lo=near?rowEdge(i)+.008:y-.138,hi=near?rowEdge(i+1)-.008:y+.138')
 html=change(html,'const l=z-.312,u=z+.312',`
 const pigment=c
 function fitted(l,u,factor){
 c=tone(pigment,factor)`)
 html=change(html,'block(max(l,mid+half),u,max(lo,sill),hi)',`block(max(l,mid+half),u,max(lo,sill),hi)
 }
 if(near)return faces(i,j,z,fitted)
 fitted(z-.312,z+.312,1)`)
 return html
}
