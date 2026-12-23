import {cards,trial,spawn,measure,offsets} from './lab.mjs'
import {step,poseOf} from './kernel.js'
import {mergeDeep} from './cards.js'
import fs from 'node:fs'
const read=p=>JSON.parse(fs.readFileSync(p+'.json'))
const fifth=read('invent/fifth'),restore=read('restore/restore'),reading=read('interpret/reading')
const rails=[...cards,mergeDeep(cards[1],fifth.patch)]
function sweep(c){return [3,4].map(i=>offsets.map(o=>{const a=trial(c,i,o);return +a.top+2*a.cross}))}
function probe(c,segs){
 let s=spawn(c),inv=0,trail=[]
 for(const [n,y,b] of segs)for(let i=0;i<n;i++){
 s=step(s,[0,y,b]);inv+=+!!poseOf(s,'hero').iframes
 trail.push([...s.hero.p,...s.dummy.p,s.hero.act?.kind||'',s.events.map(x=>x.type).join(' ')])}
 return {m:+(s.hero.p[1]+6).toFixed(3),inv,trail}
}
function turn(c){
 let s=spawn(c),air=false,peak=-1,v
 for(let i=0;i<100;i++){s=step(s,[0,air?-127:127,i>=40?1:0]);if(s.hero.p[2]>0)air=true
 if(s.hero.p[2]>peak){peak=s.hero.p[2];v=s.hero.v[1]}}
 return peak?+v.toFixed(3):null
}
const data=rails.map((c,i)=>{
 const key='WXYZV'[i],obs=measure(c),lanes=sweep(c),velocity=turn(c),roll=probe(c,[[1,127,4],[59,0,0]])
 const d={key,obs,lanes,velocity,inv:roll.inv,reading:reading[key]||{name:fifth.name,reason:fifth.idea,limit:fifth.prediction}}
 if(i<4){
 const r=restore[key],a=r.segments,raw=probe(c,a)
 let best=raw,delta=0
 for(let n=-12;n<=12;n++){
 let b=structuredClone(a),k=i===2?1:0;b[k][0]+=n;b[k+1][0]-=n
 if(b.some(x=>x[0]<1))continue
 const z=probe(c,b)
 if(Math.abs(z.m-roll.m)<Math.abs(best.m-roll.m)){best=z;delta=n}
 }
 d.repair={...r,raw:raw.m,best:best.m,delta,inv:best.inv,trail:best.trail}
 }
 console.log(key,JSON.stringify(obs),JSON.stringify(lanes),velocity,roll.inv,d.repair?.raw,d.repair?.best,d.repair?.delta)
 return d
})
const save=()=>fs.writeFileSync('data.json',JSON.stringify({data,fifth}))
save()
for(const [i,c] of rails.entries()){
 let rows=data[i].rows=[]
 for(let p of ['ground.run','ground.accel','ground.decel','jump.commit','jump.height','jump.gRise','jump.gFall','jump.air','dodge.speed','dodge.frames','moves.string.0.startup']){
 const row={p,tests:[]}
 for(let k of [.8,1.2]){
 let a=structuredClone(c),path=p.split('.'),q=path.pop(),o=path.reduce((v,x)=>v[x],a)
 o[q]=['commit','frames','startup'].includes(q)?Math.round(o[q]*k):+(o[q]*k).toFixed(4)
 const x={value:o[q]}
 if(p.startsWith('ground')||p.startsWith('jump')){
 let l=sweep(a)
 x.flips=l.flat().filter((v,j)=>(v&1)!==(data[i].lanes.flat()[j]&1)).length
 x.high=l[1].filter(v=>v&1).length;x.low=l[0].filter(v=>v&1).length
 x.rev=trial(a,8).rev;x.height=+trial(a,1).peak.toFixed(2);x.velocity=turn(a)
 }else if(p.startsWith('dodge'))x.m=+trial(a,5).dist.toFixed(3)
 else x.first=trial(a,6).hits[0]?.f??null
 row.tests.push(x)
 }
 rows.push(row)
 }
 save();console.log(data[i].key,rows.map(r=>r.tests.map(x=>x.flips).join('/')).join(' '))
}
