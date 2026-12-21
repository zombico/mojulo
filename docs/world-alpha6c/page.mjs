import {page as parent,source as prior} from '../world-alpha6b/page.mjs'
import {readFileSync} from 'node:fs'
import {plan} from './scope.mjs'
export const source=name=>readFileSync(new URL(name,import.meta.url),'utf8')
function patch(s,a,b){
 if(s.split(a).length!==2)throw Error('Expected one 6B seam: '+a)
 return s.replace(a,()=>b)
}
export function page(id,values){
 const config=plan(id,values)
 if(id==='A')return parent()
 let html=parent()
 const swap=(name,fn)=>{const base=prior(name);html=patch(html,base,fn(base))}
 swap('station.js',s=>{
  s=patch(s,'box(face(j*.64+(i%2)*.29,i*.29+.15,.024),.105,.276,.63,tone(0x805650,rand(.67,1.34)),-.202)','course(i,j,tone(0x805650,rand(.67,1.34)))')
  s=patch(s,'const top=face(d,4.09,.44)','joinery(d);const top=face(d,4.09,.44)')
  return patch(s,'glow(p(0,h*.64,.13)','role=0;surround(d,y,w,h,k);glow(p(0,h*.64,.13)')
 })
 swap('railway.js',s=>patch(s,'box([x(a+.285)+w/2,-.057,a+.285],w-.012,.115,.56,tone(0x5e4650,rand(.75,1.21)),-.22)','slab([x(a+.285)+w/2,-.057,a+.285],w-.012,tone(0x5e4650,rand(.75,1.21)),i,j)'))
 swap('primitives.js',s=>{
  if(config.maps.length){
   s=patch(s,'const mat=new T.ShaderMaterial({','const shadows=project(geo);const mat=new T.ShaderMaterial({uniforms:shadows,')
   s=patch(s,'float pool(vec3 r)',source('occlusion.glsl')+'\n float pool(vec3 r)')
   s=patch(s,'c+=vec3(1.02,.50,.123)',source('apply.glsl')+'\n c+=vec3(1.02,.50,.123)')
  }
  return 'const permitted='+JSON.stringify(config)+'\n'+source('relief.js')+'\n'+source('shadows.js')+'\n'+s
 })
 return html
}
