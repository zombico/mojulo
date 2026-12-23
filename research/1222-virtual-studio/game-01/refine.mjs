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
const out={}
for(let i=0;i<4;i++){
 const id='WXYZ'[i],c=cards[i],target=probe(c,[[1,127,4],[59,0,0]]).m
 let best={m:0}
 for(let stick=26;stick<=127;stick++){
 const seg=restore[id].segments.map(([n,y,b])=>[n,y?stick:0,b]),v=probe(c,seg)
 if(Math.abs(v.m-target)<Math.abs(best.m-target))best={...v,stick}
 }
 out[id]=best;console.log(id,best.m,best.stick)
}
fs.writeFileSync('analog.json',JSON.stringify(out))
