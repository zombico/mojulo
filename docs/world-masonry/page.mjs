import {page as station} from '../world-alpha6e/page.mjs'
import {readFileSync} from 'node:fs'
import {compile} from './layout.mjs'
export const text=file=>readFileSync(new URL(file,import.meta.url),'utf8')
export function page(w){
 let html=station('poolLarge')
 function patch(old,next){
  if(html.split(old).length!==2)throw Error('Changed upstream source: '+old)
  html=html.replace(old,()=>next)
 }
 patch('const far=allowed(\'gallery\')',`if(near)return
 if(j===8||j===18){
  const boundary=9+(j===8?-3570:2430)/(1000*Math.hypot(1,.202))
  const a=j===8?z-.312:boundary+.008,b=j===8?boundary-.008:z+.312
  return box(face((a+b)/2,y,.024),.105,.276,b-a,c,-.202)
 }
 const far=allowed('gallery')`)
 patch('function surround(d,y,w,h,k){','function surround(d,y,w,h,k){if(d===9)return')
 patch('quad(arc(a,w,.022)','if(d!==9)quad(arc(a,w,.022)')
 patch('function arch(d,y,w,h,k=0){',text('earth.js')+'\nbuildStones('+(w?JSON.stringify(compile(w)):'window.courseOutlines')+')\nfunction arch(d,y,w,h,k=0){')
 return html
}
