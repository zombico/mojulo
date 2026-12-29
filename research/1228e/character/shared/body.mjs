// Mojulo 1228c CLOSE 02. One simulation followed by optional attachments and render passes.
import {poseConfig} from './config.mjs'
import {grow,faceField} from './xeno.mjs'
import {surface14,cut05,dyes05} from './attachments.mjs'
import {adaptSkull07,pattern06,fitFrame07,join07,fairJaw,performance08,pose06,finish07} from './anatomy.mjs'

export function bindBody(person,head,marks){
 const slot=['Anika','Erik','Ren'].indexOf(person.actor)
 if(slot<0||!head?.n||!marks?.me||!marks.sto)throw Error('Unknown anatomical base or missing head')
 const skull=adaptSkull07(head)
 const meshes=new Map()
 let field,revision=0
 return {pose(options={}){
   const cfg=poseConfig(person,options)
   const {fast,alien,traits,t,act07,who05:index}=cfg
   const lod=fast?2:1
   if(!meshes.has(lod)){
     const mesh=join07(skull,fitFrame07(pattern06(lod),slot))
     fairJaw(mesh,marks,slot)
     meshes.set(lod,mesh)
   }
   const id=++revision,mesh=meshes.get(lod),carrier=mesh.body
   const {body,h}=performance08(cfg)
   pose06(carrier,body,h,cfg)
   finish07(mesh)
   const sample=surface14(carrier)
   function surface(u,v){
     if(id!==revision)throw Error('Sample the latest pose')
     if(!Number.isFinite(u)||!Number.isFinite(v))throw Error('Invalid surface address')
     return sample(u,v)
   }
   const look=Math.min(1,Math.max(-1,h.gaze[0]/13)),wave=Math.exp(-(((t-2.91)/.58)**2))
   const fins=alien?grow({traits,type:3,seed:cfg.seed07,time:t,look,blink:h.state.AU45||0,low:fast,
     motion:1,alert:act07===3?1:act07===2?-.71:.73*wave+.14*look},field??=faceField(head)):null
   return {mesh,carrier,body,h,cfg,fins,surface,fit(kit={}){
     if(id!==revision)throw Error('Fit the latest pose')
     const {fit=index,cape=fit,clad=true,adorn=true,personal=true,fabric=dyes05[fit],ease05=1,profile05=null}=kit
     if(![0,1,2].includes(fit)||![0,1,2,3].includes(cape))throw Error('Unknown clothing path')
     return cut05(surface,{...cfg,fit,cape,clad,adorn,personal,fabric,ease05,profile05,redD:kit.redD})
   }}
 }}
}
