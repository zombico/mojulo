import {page as parent,poses as original} from '../world-alpha6f/page.mjs'
import {readFileSync} from 'node:fs'
export const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
export const poses=[...original,
 {name:'Turn away',pos:original[3].pos,look:[-4,27,2]},
 {name:'Look back',pos:original[3].pos,look:[-9,25,1.8]}]
export function page(){
 let html=parent()
 function patch(key,value){
  if(html.split(key).length!==2)throw Error(key)
  html=html.replace(key,()=>value)
 }
 patch('let mode=\'E\'',read('observer.js')+'\n let mode="G"')
 patch('for(const t of tiles){','const choices=mode==="G"?observe():mode==="F"?tiles.map(t=>Number(abs(t.d+2-eye[1])<5.4)):null\n  for(const [index,t] of tiles.entries()){')
 patch("const high=mode==='D'",'const high=choices?choices[index]>0:mode==="D"')
 patch('mode:{value:0}', 'fade:{value:new T.Vector3(1,1,1)},mode:{value:0}')
 patch('attribute float rise;','attribute float rise; uniform vec3 fade;')
 patch('point.x+=rise*amount;',`float u=(uv.x*129.-.5)/128.;
    float edge=mix(fade.x,fade.y,smoothstep(0.,.0625,u));
    edge=mix(edge,fade.z,smoothstep(.9375,1.,u));
    point.x+=rise*amount*edge;`)
 patch("t.mesh.material.uniforms.mode.value='ABCDE'.indexOf(mode)",`const u=t.mesh.material.uniforms
   u.mode.value='ABCDEG'.indexOf(mode)
   const a=choices?.[index]??1
   u.fade.value.set(min(a,choices?.[index-1]??1),a,min(a,choices?.[index+1]??1))`)
 patch('return {beds,edges','return {observer,base,beds,edges')
 return html
}
