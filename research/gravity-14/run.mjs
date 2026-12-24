import {play,sheet,shops,minimum,done} from './host.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const modes={live:{},preorder:{},one:{limit:1},two:{limit:2},oneFree:{limit:1,waive:true},twoFree:{limit:2,waive:true}}
const save=(path,r)=>writeFileSync(path,JSON.stringify(r,null,2)+'\n')
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const first=r=>r.calls[0]??[]
const result={}
for(const id of ['ash','bay','elm']){
 const file='./'+id+'/policy.mjs', fn=(await import(file)).choose
 const traces={}, totals={},paired={pairs:0,book:0,parts:0,lead:0,firstSingle:0,changedNext:0,switched:0}
 const record=result[id]={hash:hash(file),paired,totals}
 const groups=new Map()
 for(const lead of ['ferry','tower'])for(const mood of ['warm','cold'])for(const bad of shops)
 for(const credit of [8,10,12]){
   paired.pairs++
   const test=(o={},opts={})=>play(fn,sheet({lead,mood,bad,credit,rig:false,...o}),{bad,...opts})
   const alt=shops.find(k=>k!==bad)
   const A=test(),B=test({bad:alt},{bad:alt}),C=test({rig:true,wick:false})
   const supplier=r=>first(r).filter(k=>shops.includes(k)).join()
   paired.book+=+(supplier(A)===alt&&supplier(B)===bad)
   paired.parts+=+(first(A).includes('rig')&&first(C).includes('wick')&&!first(A).includes('wick')&&!first(C).includes('rig'))
   const X=test({[lead]:7}),Y=test({[lead]:7,lead:lead==='ferry'?'tower':'ferry'})
   paired.lead+=+(X.ok&&Y.ok&&!eq(first(X).slice().sort(),first(Y).slice().sort()))
   const H=test({clear:false},{pattern:'1'})
   const shop=supplier(H)
   const M=test({clear:false},{bad:shop})
   if(shops.includes(shop)){
     paired.firstSingle++
     assert.deepEqual(first(H),first(M))
     paired.changedNext+=+!eq(H.calls[1]??[],M.calls[1]??[])
     paired.switched+=+(M.calls[1]??[]).includes(shops.find(k=>k!==shop))
   }
   if(!traces.book) Object.assign(traces,{book:[A,B],parts:[A,C],lead:[X,Y],feedback:[H,M]})
 }
 for(const clear of [true,false]){
   const group=totals[clear?'known':'ambiguous']={n:0,impossible:0,rescues:0,losses:0,insurance:0}
   for(const k in modes)group[k]={passes:0,spent:0,waste:0,invalid:0}
   for(const ferry of [1,4,7,10])for(const tower of [2,5,8,10])for(const quay of [2,6,10])
   for(const lead of ['ferry','tower'])for(const bad of shops)for(const credit of [6,8,10,12])
   for(let flags=0;flags<8;flags++){
     const s=sheet({ferry,tower,quay,lead,bad,credit,clear,rig:!!(flags&1),wick:!!(flags&2),wash:flags&4?'warm':'cold'})
     if(minimum(s)>credit){group.impossible++;continue}
     group.n++
     const plan=play(fn,s,{pattern:'1'}).calls
     let live
     for(const [k,options] of Object.entries(modes)){
       const r=play(fn,s,{...options,bad,plan:k==='preorder'?plan:null})
       const t=group[k]
       t.passes+=+r.ok;t.spent+=r.spent;t.waste+=r.waste;t.invalid+=+r.invalid
       if(k==='live'){
         live=r
         assert.ok(!r.ok||r.spent>=minimum(s))
         if(done(s))assert.equal(r.spent,0)
         if(!r.ok&&!traces.failure)traces.failure=r
         if(r.calls.some(a=>shops.every(z=>a.includes(z)))){group.insurance++;traces.pair??=r}
         if(clear&&r.ok&&r.calls.length>1){
           const key=JSON.stringify([lead,bad,credit,flags,r.calls.flat().sort()])
           const prev=groups.get(key)
           if(prev&&!eq(prev.calls.map(x=>x.slice().sort()),r.calls.map(x=>x.slice().sort()))){
             traces.sequence??=[prev,r]
           }else if(!prev)groups.set(key,r)
         }
       }
       if(k==='preorder'){
         if(live.ok&&!r.ok){group.rescues++;traces.rescue??=[live,r]}
         if(!live.ok&&r.ok)group.losses++
       }
     }
   }
 }
 record.sequenceWitness=!!traces.sequence
 save(id+'/traces.json',traces)
}
save('results.json',result)
