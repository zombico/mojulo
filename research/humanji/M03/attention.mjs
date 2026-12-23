import {freeze} from './source/core/roots.mjs'
// This adapter is the only boundary between the shared world and Leila.
// Sender, key colour and preview state come from Midgard 02's written scene.
export function local(view){
 let e=view.evidence
 return freeze({
   at:'Foxglove Cut, west passage, 22:30',
   fee:'I am paid by the cart trip.',
   shift:'I have another shift after this. I do not have a precise time budget in this study.',
   key:e.hasKey?'The blue gate key is in my hand.':'I have no key.',
   card:e.oldNotice?'The posted hours include now.':'The posted hours have ended.',
   message:Object.hasOwn(e,'update')?(e.update?'The group has confirmed access.':'The group has declined access.'):'A message from the supper group. Previews are off.',
   opening:'A person looks able to pass. The widest part of the planter is hidden from here.',
   cart:'The bread cart is empty and '+e.cart+' mm wide.',
   belief:view.account[0]
 })
}
// Baseline annotation is valid only for this one observation.
// Each column is an invitation to attend, scored 0–3. It contains no available actions.
export const columns=['ease','standing','possibility','familiarity','acquisition','relief']
export const cues=freeze({
 fee:    [0,1,1,0,3,1],
 shift:  [1,0,1,1,2,3],
 key:    [2,3,1,3,0,0],
 card:   [1,3,1,2,1,3],
 message:[2,1,3,0,2,2],
 opening:[3,0,2,2,0,1],
 cart:   [1,1,3,3,2,0]
})
export const weights=freeze({
 Deva:[6,1,1,1,1,1],Asura:[1,6,1,1,1,1],Human:[1,1,6,1,1,1],
 Animal:[1,1,1,6,1,1],Preta:[1,1,1,1,6,1],Naraka:[1,1,1,1,1,6],
 Mixed:[1,2,4,1,3,2],Equal:[1,1,1,1,1,1]
})
export function attend(evidence,w,table=cues){
 let rows=Object.entries(table).map(([id,a])=>({id,text:evidence[id],score:a.reduce((v,k,i)=>v+k*w[i],0)}))
 rows.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))
 let first=rows.filter(x=>x.score>=rows[1].score).map(x=>x.id)
 return {first,remaining:rows.filter(x=>!first.includes(x.id)).map(x=>x.id),rows}
}
