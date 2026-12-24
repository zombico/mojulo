import {play,ids} from './probe.mjs'
import {poleCard} from './cards.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const round=x=>+x.toFixed(3)
function trace(id,d,h,cut){
 const c=poleCard(id)
 if(cut==='release')c.jump.cut=1
 const {events,path}=play(c,d,h,cut==='carry')
 assert(path.flat().every(Number.isFinite))
 const land=events.find(([i,k])=>k==='land')?.[0]??null
 const y=land===null?null:path.at(-1)[1]
 return {id,d,h,cut,land,y,peak:Math.max(...path.map(p=>p[2])),events,path}
}
function judge(t,shift=0){
 if(t.land===null)return 'ground'
 const bell=t.path.some(([x,y,z])=>Math.abs(y-5-shift)<=.25&&z>=1.9)
 if(t.y>=5.3+shift&&t.y<=6.3+shift&&!bell)return 'quiet'
 if(t.y>=9+shift&&t.y<=10+shift&&bell)return 'call'
 return 'miss'
}
const rails=ids.map(id=>[trace(id,0,60),trace(id,6,60),trace(id,6,5)])
const trials=[]
for(const id of ids)for(const cut of id==='galaxy-boy'?['intact','carry','release']:['intact']){
 const rows=[]
 for(let h=1;h<=36;h++)rows.push(trace(id,6,h,cut))
 for(const shift of [-.25,0,.25]){
 const counts={}
 for(const t of rows)(counts[judge(t,shift)]??=[]).push(t.h)
 trials.push({id,cut,shift,counts})
 console.log(id,cut,shift,counts.quiet?.join(','),counts.call?.join(','))
 }
}
writeFileSync('results.json',JSON.stringify({rails,trials},(k,v)=>typeof v==='number'?round(v):v,1))
// Recompose in the host body's units. Only two example presses set the geometry.
function compose(a,b){
 if(a.land===null||b.land===null)return null
 const gap=b.y-a.y
 if(gap<1.5)return null
 const station=b.path.find(p=>p[2]===b.peak)[1]
 const threshold=(a.peak+b.peak)/2
 if(b.peak-a.peak<.35)return null
 return {near:a.y,far:b.y,station,threshold,radius:Math.min(.6,gap/3)}
}
function resolve(t,g){
 if(!g||t.land===null)return 'unavailable'
 const rang=t.path.some(([x,y,z])=>Math.abs(y-g.station)<=.25&&z>=g.threshold)
 if(!rang&&Math.abs(t.y-g.near)<=g.radius)return 'quiet'
 if(rang&&Math.abs(t.y-g.far)<=g.radius)return 'call'
 return 'miss'
}
const recast=[]
for(const id of ids){
 const g=compose(trace(id,6,5),trace(id,6,30))
 const counts={}
 if(g)for(const d of [5,6,7])for(const h of [3,4,6,7,26,28,32,34]){
 const t=trace(id,d,h)
 const result=resolve(t,g)
 ;(counts[result]??=[]).push([d,h])
 }
 recast.push({id,g,counts})
 console.log(id,g&&Object.values(g).map(round),Object.entries(counts).map(([k,v])=>[k,v.length]))
}
writeFileSync('recast.json',JSON.stringify(recast,null,2))
