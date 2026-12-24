// Exploratory ablation after inspecting main results. Suppress the second
// workshop in each paired dispatch. Replan with the credit retained.
import {sheet,play,shops,minimum} from './host.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out={}
for(const id of ['ash','bay','elm']){
 const {choose}=await import('./'+id+'/policy.mjs')
 function single(s){
   const a=choose(s)
   return a.filter((k,i)=>!shops.includes(k)||!a.slice(0,i).some(x=>shops.includes(x)))
 }
 const rows=out[id]={}
 for(const pattern of ['001','100','111']){
   const row=rows[pattern]={exposed:0,saved:0,lost:0,extraSpend:0,unchanged:0}
   for(const ferry of [1,4,7,10])for(const tower of [2,5,8,10])for(const quay of [2,6,10])
   for(const lead of ['ferry','tower'])for(const bad of shops)for(const credit of [6,8,10,12])
   for(let flags=0;flags<8;flags++){
     const s=sheet({ferry,tower,quay,lead,bad,credit,clear:false,rig:!!(flags&1),wick:!!(flags&2),wash:flags&4?'warm':'cold'})
     if(minimum(s)>credit) continue
     const r=play(choose,s,{bad,pattern})
     if(!r.calls.some(a=>shops.every(z=>a.includes(z)))) continue
     const t=play(single,s,{bad,pattern})
     assert.ok(!t.invalid)
     row.exposed++
     row.extraSpend+=r.spent-t.spent
     if(r.ok&&!t.ok){row.saved++;if(!rows.example)rows.example=[r,t]}
     else if(!r.ok&&t.ok)row.lost++
     else row.unchanged++
   }
 }
}
writeFileSync('insurance.json',JSON.stringify(out,null,2)+'\n')
