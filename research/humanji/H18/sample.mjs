import {make} from './fields.mjs'
import fs from 'node:fs'
const spec={torso:[.76,1.43,67,64],upperArm:[1.025,1.37,23,32],foreArm:[.76,1.025,22,32],thigh:[.404,.77,26,32],shank:[.06,.404,28,32]}
const profiles={}
for(let name of ['skinny','athletic','heavyset','jacked']){
 const {F,limbs,section}=make(name)
 const data={}
 for(let [part,[min,max,n,s]] of Object.entries(spec)){
 const rows=[]
 for(let i=0;i<=n;i++){
 const z=min+(max-min)*i/n
 const r=section(part,z,s)
 if(r.some(x=>!Number.isFinite(x)||!x))throw Error([part,name,z,r.filter(x=>!x).length])
 rows.push(r.map(v=>Math.round(v*100000)))
 }
 data[part]=rows
 }
 profiles[name]=data
 console.log(name,F.masses.muscles.length,Object.values(limbs).map(v=>v.prims.length))
}
fs.writeFileSync('profiles.json',JSON.stringify({profiles,spec}))
