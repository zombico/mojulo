import {build as coast} from '../s07/merge.mjs'
import {build} from './harbour.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const base=coast(),w=build()
assert.deepEqual(w,build())
assert.deepEqual(w.forms.slice(0,base.forms.length),base.forms)
for(let k of ['route','camera','anchors','locked'])assert.deepEqual(w[k],base[k])
function clip(p,k,s,a){
 let q=[]
 for(let i=0;i<p.length;i++){
 const x=p[i],y=p[(i+1)%p.length],u=s*(x[k]-a),v=s*(y[k]-a)
 if(u>=0)q.push(x)
 if((u>=0)!=(v>=0))q.push(x.map((r,j)=>r+(y[j]-r)*u/(u-v)))
 }return q}
function test(forms,x0,x1,y,z){
 let hits=new Set(),support=new Set(),n=Math.round((x1-x0)*8)+1
 for(let f of forms)for(let i=0;i<f.xyz.length;i+=9){
 let p=[0,3,6].map(j=>f.xyz.slice(i+j,i+j+3))
 if(p.every(a=>a[0]<x0)||p.every(a=>a[0]>x1)||p.every(a=>a[2]>z+1)||p.every(a=>a[2]<z-1)||p.every(a=>a[1]<y-.015))continue
 let q=p
 for(let [k,a,b] of [[0,x0+.001,x1-.001],[1,y+.015,y+2.399],[2,z-.999,z+.999]])q=clip(clip(q,k,1,a),k,-1,b)
 if(q.length)hits.add(f.id)
 for(let j=0;j<5;j++){
 let t=z+.499*(j-2)
 q=clip(clip(clip(clip(p,2,1,t-1e-8),2,-1,t+1e-8),1,1,y-.015),1,-1,y+.015)
 if(!q.length)continue
 let xs=q.map(a=>a[0])
 for(let k=Math.max(0,Math.ceil((Math.min(...xs)-x0)*8-.00001));k<n&&k<=(Math.max(...xs)-x0)*8+.00001;k++)support.add(j*n+k)
 }}
 return {samples:n*5,supported:support.size,obstructions:[...hits]}}
const bridge=test(w.forms,-72,72,12,0),quay=test(w.forms,80,120,3.4,86.56)
let counts={}
for(let f of w.forms.slice(base.forms.length)){
 counts[f.group]=(counts[f.group]||0)+f.xyz.length/9
 assert(f.xyz.every((v,i)=>v>=w.change.bounds[0][i%3]&&v<=w.change.bounds[1][i%3]),f.id)
}
const record={revision:w.revision,parent:w.parent,replay:true,unchanged:base.forms.length,added:w.forms.length-base.forms.length,counts,bridge,quay,decisions:w.decisions.slice(base.decisions.length),limits:w.limits}
console.log(bridge,quay,counts)
writeFileSync('Sky-S08-Review.json',JSON.stringify(record,null,2))
for(let r of [bridge,quay])assert(!r.obstructions.length&&r.supported===r.samples)
