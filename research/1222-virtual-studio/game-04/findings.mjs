import fs from 'node:fs'
import {simulate} from './engine.mjs'
let rows=JSON.parse(fs.readFileSync('results.json'))
for(let z of rows){
 let best=Math.min(...z.bare.map(d=>simulate(z.w,0,d).f)),pr=[],fast=[],early=[],first=300
 for(let [d,row] of z.grid.entries())for(let [r,p] of row){
 let a=simulate(z.w,0,d,r)
 if(p){pr.push([d,r]);first=Math.min(first,a.f);if(Number.isFinite(best)&&a.f<best)fast.push([d,r])}
 else if(a.f<best)early.push([d,r])
 }
 z.stats={best,first,protected:pr.length,fast:fast.length,early:early.length,adv:[...new Set(fast.map(t=>t[0]))],faster:best-first}
 for(let review of z.reviews){
 let grid=review.log.map(([l,d,r,e])=>[l,d,r,e,z.grid[d].some(([t,h])=>t===r&&h)])
 review.probes=grid
 }
 console.log(z.name,best,first,pr.length,fast.length,early.length,z.stats.adv.length)
}
fs.writeFileSync('view.json',JSON.stringify(rows))
