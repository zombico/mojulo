import {sculpt,ensoul} from './clay.js'
import {encode} from './glb.js'
export function createExecutor(){
 let signature=null,active=null,builds=0,updates=0
 function compile(card,episode=13){
 const t=structuredClone(card)
 if(t.fiction?.deliberateRealPersonBasis!==false)throw Error('A fictional trait card is required')
 t.body.physique??='athletic'
 if(!['athletic','skinny','heavyset','jacked'].includes(t.body.physique))throw RangeError('Unknown physique')
 for(let [key,a,b] of [['armScale',.85,1.15],['breadth',.88,1.14],['height',1.65,1.65]]){
 const x=t.body[key]
 if(!Number.isFinite(x)||x<a||x>b)throw RangeError('Outside fitted range for '+key)
 }
 if(!t.experiences.some(e=>e.id===episode))throw RangeError("Unknown experience")
 const record=ensoul(t,episode)
 const key=JSON.stringify([t.body,t.rest,t.identity,record.soul.materials])
 const rebuild=key!==signature
 if(rebuild){
 const rig=sculpt(t,episode)
 active=rig;signature=key;builds++
 }else{active.record=record;updates++}
 return {actor:active,receipt:{operation:rebuild?'Rebuilt body and rig':'Reused body and rig',builds,updates,vertices:active.mesh.geometry.attributes.position.count,bones:active.bones.length,profile:record.physique,experience:episode}}
 }
 function sample(t,target=.66){
 if(!Number.isFinite(target)||target<.42||target>.75)throw RangeError("Target outside fitted range")
 if(!active)throw Error('Compile a character first')
 return active.pose(t,target)
 }
 function exportGLB(target=.66){
 if(!Number.isFinite(target)||target<.42||target>.75)throw RangeError("Target outside fitted range")
 if(!active)throw Error('Compile a character first')
 return encode(active,target)
 }
 return {compile,sample,exportGLB}
}
