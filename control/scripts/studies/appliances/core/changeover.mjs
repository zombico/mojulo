import {screen} from './appliance.mjs'
// Coordinates relative to horizontal pivot, millimetres. Negative rotation about x.
export function envelope({height,reach,face,lip,thickness,back,margin}){
 if(![height,reach,face,lip,thickness,back,margin].every(v=>Number.isFinite(v)&&v>=0)||!thickness)throw Error('geometry')
 // rounded toe centre travels in front during indexing. Rear edge of tine root is inset.
 const radius=Math.max(Math.hypot(reach-2.5,lip)+2.5,Math.hypot(face,thickness/2))
 return {radius,front:Math.ceil(radius+margin),rear:back-radius,bladeGap:height-face,toeGap:height-reach,
 feasible:height>=reach&&height>=Math.hypot(face,thickness/2)&&back>=radius+margin}
}
export function changeover(w,goal,spec){
 const modes=['comb','blade']
 if(!modes.includes(goal)||!spec?.feasible||!modes.includes(w?.mode))return 'HOLD'
 if(w.mode===goal)return w.locked===true?'READY':'HOLD'
 if(w.locked!==true||!screen(w,{speed:[0,0],load:[0,0],free:[0,1e6]}).ok)return 'HOLD'
 return w.free<spec.front?'WITHDRAW':'INDEX'
}
