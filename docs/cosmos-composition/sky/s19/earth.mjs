import {createEarth} from './D09/control/lib/graph/rupa/earth-world.mjs'
import fs from 'node:fs'
const load=f=>JSON.parse(fs.readFileSync('Sky-S19-'+f+'.json'))
let m=load('Rain')
let e=createEarth({models:[m],initial:m.physicalRevision})
e.advance(1)
const results={}
for(let [k,p] of Object.entries(load('Audit').probes)){
 const {stateKey,u,v}=p.target
 const s=e.sample({stateKey,u,v})
 console.log(k,s);results[k]=s
 if(s.access!==Number(p.direct))throw Error(k)
}
fs.writeFileSync('Earth-check.json',JSON.stringify(results,null,2))
const snap=e.snapshot(),count=snap.surfaces.reduce((a,f)=>a+f.access.length,0),exposed=snap.surfaces.reduce((a,f)=>a+f.access.reduce((s,n)=>s+n,0),0)
console.log(count,exposed)
if(fs.existsSync('Comparison.json')){
 const expected=JSON.parse(fs.readFileSync('Comparison.json'))
 if(expected.count!==count||expected.exposed!==exposed)throw Error('raster totals differ')
}
