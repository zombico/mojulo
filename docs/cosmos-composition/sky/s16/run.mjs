import {layout as hall} from './s14/physical.mjs'
import {layout} from './s15/physical.mjs'
import {propose,verify} from './rigid.mjs'
import {createEarth} from './D09/control/lib/graph/rupa/earth-world.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const save=(name,obj)=>fs.writeFileSync(name+'.json',JSON.stringify(obj))
const west=layout(1,1).model,east=layout(1,-1).model,down=hall(6).model,up=hall(0).model
const id=west.assignments[0].id
const lid=m=>m.patches.find(p=>p.id===id+'/top')
const copy=structuredClone(east)
copy.physicalRevision+='-replacement'
for(let p of copy.patches)if(p.substrate===id)p.stateKey+='@fresh'
const turn=structuredClone(west)
turn.physicalRevision+='-in-place'
turn.assignments[0].rotationQuaternionXYZW=[0,1,0,0]
for(let f of turn.patches.filter(p=>p.substrate===id)){
 const flip=([x,y,z])=>[+(219.9-x).toFixed(8),y,+(158-z).toFixed(8)]
 f.origin=flip(f.origin);f.corners=f.corners.map(flip)
 for(let k of ['u','v','outward'])f[k]=[-f[k][0],f[k][1],-f[k][2]]
}
const UV=[[.55,.37],[.45,.63]]
const xyz=(p,[u,v])=>p.origin.map((x,i)=>+(x+p.u[i]*u+p.v[i]*v).toFixed(6))
// Three occluders expose an asymmetric notch on the original lid.
function prime(m){
 const top=lid(m)
 const patches=m.patches.filter(p=>p.substrate===id)
 for(let [u,v,w,h] of [[0,0,.5,1],[.5,.5,.5,.5],[.8,0,.2,.25]]){
  const name='mask/'+patches.length
  const at=(x,y)=>{let p=xyz(top,[x,y]);p[1]+=1;return p}
  patches.push({id:name,substrate:name,stateKey:name,materialRef:'screen',kind:'solidBoundary',role:'occluder',outward:[0,1,0],origin:at(u,v),u:[.7*w,0,0],v:[0,0,-.7*h],corners:[at(u,v),at(u+w,v),at(u+w,v+h),at(u,v+h)]})
 }
 return {schema:m.schema,frame:m.frame,physicalRevision:m.physicalRevision+'-mask',patches}
}
const seed=prime(west),seed14=prime(down)
const fresh=structuredClone(turn)
fresh.physicalRevision+='-replacement'
for(let p of fresh.patches)if(p.substrate===id)p.stateKey+='@fresh'
const models={fresh,seed,seed14,down,up,west,turn,east,copy}
fs.mkdirSync('physical',{recursive:true})
for(let [k,m] of Object.entries(models))save('physical/'+k,m)
const edits={},cases=[]
for(let [a,b] of [['down','up'],['west','turn'],['west','east'],['east','west'],['west','copy'],['west','fresh']]){
 const A=models[a],B=models[b],d=propose(A,B)
 const verdict=verify(A,B,d)
 assert.deepEqual(verify(A,{...B,patches:B.patches.slice().reverse()},d),verdict)
 edits[a+'-'+b]=d
 cases.push({a,b,...verdict,coordinates:UV.map(uv=>xyz(lid(B),uv)),key:lid(B).stateKey})
}
save('edits',edits)
const failures={}
for(let [name,change] of Object.entries({
 missing:(p,d)=>d.groups.shift(),wrongAngle:(p,d)=>d.groups[0].rotationQuaternionXYZW=[0,0,0,1],
 reflection:p=>p.u[0]*=-1,scale:p=>p.v[2]*=2,offset:p=>p.origin[0]+=.01,
 normal:p=>p.outward[1]=-1,corner:p=>p.corners[0][2]+=.01,material:p=>p.materialRef='stone',
 stale:(p,d)=>d.source='stale',partialReset:p=>p.stateKey+='@new',duplicate:(p,d,m)=>m.patches.push(p)
})){
 const m=structuredClone(turn),d=structuredClone(edits['west-turn'])
 change(lid(m),d,m)
 try{verify(west,m,d)}catch(e){failures[name]=e.message}
 assert(failures[name],name)
}
const reads=(e,m)=>UV.map(([u,v])=>e.sample({stateKey:lid(m).stateKey,u,v}))
const logs=[]
let grid
for(let [start,prior,target] of [[seed14,down,up],[seed,west,turn],[seed,west,east],[seed,west,fresh]]){
 const e=createEarth({models:[start,prior,target],initial:start.physicalRevision})
 e.advance(3);e.apply([{revision:prior.physicalRevision}])
 const before=reads(e,prior)
 assert.deepEqual(before.map(x=>x.mm),[3,0])
 const s=e.snapshot().surfaces.find(f=>f.stateKey===lid(prior).stateKey)
 const measured={width:s.w,height:s.h,mm:Array.from(s.held,x=>x*1000)}
 if(grid)assert.deepEqual(grid,measured)
 grid=measured
 let outcome='accepted'
 try{e.apply([{revision:target.physicalRevision}])}catch(err){outcome=err.message}
 assert.equal(outcome,target===up||target===fresh?'accepted':'REMAP_REQUIRED')
 const after=reads(e,target===fresh?fresh:prior)
 if(target===fresh)assert.deepEqual(after.map(x=>x.mm),[0,0])
 else if(target!==up)assert.deepEqual(after,before)
 else assert.deepEqual(after.map(x=>x.mm),[3,0])
 const active=outcome==='accepted'?target:prior
 const post=e.snapshot().surfaces.find(f=>f.stateKey===lid(active).stateKey)
 assert.deepEqual(Array.from(post.held,x=>x*1000),target===fresh?Array(784).fill(0):grid.mm)
 logs.push({verifiedCells:784,target:target.physicalRevision,before,outcome,after})
}
assert.equal(grid.mm.filter(Boolean).length,154)
const witnesses={}
for(const [name,m] of Object.entries(models)){
 const p=lid(m)
 witnesses[name]={revision:m.physicalRevision,origin:p.origin,u:p.u,v:p.v,xyz:UV.map(uv=>xyz(p,uv)),key:p.stateKey,support:m.assignments?.[0].support}
}
// Recover the local address of every cell centre from the destination's world coordinates.
for(let m of [turn,east]){
 const f=lid(m),o=lid(west),pivot=west.assignments[0].to,to=m.assignments[0].to
 for(let i=0;i<grid.mm.length;i++){
  const uv=[(i%28+.5)/28,(Math.floor(i/28)+.5)/28]
  const x=xyz(o,uv).map((n,j)=>to[j]+(j===1?1:-1)*(n-pivot[j]))
  const local=[f.u,f.v].map(axis=>axis.reduce((a,n,j)=>a+n*(x[j]-f.origin[j]),0)/axis.reduce((a,n)=>a+n*n,0))
  assert.equal(Math.floor(local[0]*28)+28*Math.floor(local[1]*28),i)
 }
}
const report={witnesses,id,UV,cases,failures,logs,grid}
save('Sky-S16-Audit',report)
console.log(cases.map(c=>[c.a,c.b,c.preserved,c.reset]),failures,grid.mm.filter(Boolean).length)
fs.writeFileSync('Sky-S16.html',fs.readFileSync('viewer','utf8').replace('DATASET',JSON.stringify(report)))
