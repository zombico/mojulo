// Fictional prop-relative envelopes in mm, no anatomical or equipment calibration.
import {inspect} from './space.mjs'
export const hand={
 id:'iva.right',palmWidth:82,
 fingers:{T:{reach:47,order:0},I:{reach:71,order:1},M:{reach:78,order:2},R:{reach:70,order:3},L:{reach:55,order:4}},
 familiar:['I','M','R','L'],traces:{M:'smooth patch on side',L:'short white line beside nail'}
}
export const conditions={
 pencil:{load:'local contact',parts:[['oppose','T',24],['guide','IMRL',51],['rest','IMRL',45]],pairs:[['guide','rest']],dry:false},
 brake:{load:'lever resistance',parts:[['retain','T',24],['pull','IMRL',67],['share','IMRL',67]],pairs:[['pull','share']],dry:false},
 water:{parts:[['sample','IMRL',68]],cold:true,deposit:'water'},
 page:{parts:[['oppose','T',24],['lift','IMRL',53]],dry:true},
 choir:{parts:[['span','T',0]],spread:true}
}
// The two roles in a pair progress from thumb side toward little finger.
// A spread uses a separate aperture test. It requires all digits free.
export function solve(h,task,{busy=[],wet=[],boxes=[],complete=true,revision=0,practice=true}={}){
 const free=Object.keys(h.fingers).filter(d=>!busy.includes(d))
 const choices=[],rejected=[]
 const region={a:[0,0,0],b:[h.palmWidth+28,230,90]}
 const clearance=task.spread?inspect(region,boxes,{revision,complete}):null
 const parts=task.parts
 function search(i,used){
 if(i===parts.length){
 let reason=[]
 let ds=task.spread?Object.keys(h.fingers):Object.values(used)
 for(const [role,,min] of parts)if(h.fingers[used[role]].reach<min)reason.push(role+' out of reach')
 if(ds.some(d=>!free.includes(d)))reason.push('occupied digit')
 if(task.dry&&ds.some(d=>wet.includes(d)))reason.push('would wet paper')
 if(clearance&&clearance.status!=='clear')reason.push(clearance.status)
 for(const [u,v] of task.pairs??[])if(h.fingers[used[v]].order-h.fingers[used[u]].order!==1)reason.push('not ordered neighbours')
 let candidate={contacts:task.spread?{span:ds.join('')}:{...used},digits:ds}
 if(reason.length)rejected.push({...candidate,reason})
 else choices.push(candidate)
 return}
 const [role,pool]=parts[i]
 for(const d of pool)if(!Object.values(used).includes(d))search(i+1,{...used,[role]:d})
 }
 search(0,{})
 let preferred=choices
 if(practice&&choices.length>1){
 const first=choices.map(x=>x.digits.find(d=>d!=='T'))
 const lead=h.familiar.find(d=>first.includes(d))
 if(lead)preferred=choices.filter((_,i)=>first[i]===lead)
 }
 return {clearance,choices,preferred,rejected}
}
// Apply only when the writer actually uses an eligible contact.
export function touch(state,task,contact){
 const wet=new Set(state.wet??[])
 if(task.deposit==='water')for(const d of contact.digits)wet.add(d)
 return {...state,wet:[...wet],evidence:contact.digits.map(d=>({digit:d,
 temperature:task.cold?'cold':null,pressure:task.load??null}))}
}
