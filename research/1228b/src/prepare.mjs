import {gzipSync} from 'node:zlib'
import {frameBody} from '../../../control/lib/graph/assault-frame/body.js'
import {frameClips} from '../../../control/lib/graph/assault-frame/clips.js'
import {MTS} from '../../../control/lib/graph/assault-frame/mts.js'
import {CAMPAIGN_LEVELS} from '../../../control/lib/graph/gameworld/warlords-campaign.js'

function pack(spec,castShell=false) {
 let body=frameBody(spec.build,{palette:spec.palette,profile:spec.profile,wear:spec.wear||'used'})
 let {idle,forward,boost,hover,boost_left,boost_right,land}=frameClips(body)
 const bones=body.bones.map(b=>{
   const v=[]
   for(let f of castShell?[]:body.faces.get(b.id)){
     let col=parseInt(f.albedo.slice(1),16)
     let a=f.corners,ns=f.cornerNormals||a.map(()=>f.outNormal)
     let e=a[0],p=a[1].map((t,i)=>t-e[i]),q=a[2].map((t,i)=>t-e[i])
     let cross=p.map((_,i)=>p[(i+1)%3]*q[(i+2)%3]-p[(i+2)%3]*q[(i+1)%3])
     let flip=cross.reduce((a,b,i)=>a+b*f.outNormal[i],0)<0
     for(let j=1;j<a.length-1;j++)for(const k of (flip?[0,j+1,j]:[0,j,j+1])){
       v.push(...a[k].map((x,i)=>Math.round(1000*(x-b.head[i]))),...ns[k].map(x=>Math.round(127*x)),col,({chrome:1,gunmetal:2,glow:3,lens:4,stencil:5})[f.material]||0)
     }
   }
   return {...b,v}
 })
 return {bones,leg:body.rig.legs,height:body.height,clips:{idle,forward,boost,hover,boost_left,boost_right,land},thrusters:body.thrusters,mounts:body.mounts}
}

export function actors(){
 const survey=CAMPAIGN_LEVELS.find(([id])=>id==='survey')[1]
 const hero=pack(survey.airspace.frame)
 const cole=pack(survey.goal.operation.allies[0])
 const rhino=pack(MTS.rhino,true)
 rhino.leg={...rhino.leg,outrigger:.934}
 return gzipSync(JSON.stringify({hero,cole,rhino}),{level:8})
}
