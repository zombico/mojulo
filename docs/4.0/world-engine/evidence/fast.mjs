import {weave} from './fixtures/loom.mjs'
import {make,base} from './fixtures/engine.mjs'
import {test as rain} from './shelter.mjs'
import {test as view} from './open.mjs'
import {test as sound} from './sound.mjs'
import fs from 'node:fs'
const {codes,train,test}=JSON.parse(fs.readFileSync('plan.json'))
const baseScreen=make([weave('0'.repeat(12))],false).t.slice()
let parts=[baseScreen]
for(let i=0;i<12;i++)for(let c of '12'){
 let code='0'.repeat(i)+c+'0'.repeat(11-i)
 parts.push(make([weave(code)],false).t.slice(baseScreen.length))
}
const count=x=>x.toString(2).replaceAll('0','').length
const sight=parts.map(t=>view(t))
function measure(w){
 const masks=parts.map((t,i)=>[...rain(t,...w),sight[i],sound(t,w[2])])
 return codes.map(k=>{
  let result=masks[0].slice()
  for(let j=0;j<12;j++)if(+k[j])for(let b=0;b<5;b++)result[b]|=masks[2*j+(+k[j])][b]
  const y=result.map(count);y[3]=1320-y[3];return y
 })
}
for(let [label,weather]of [['archive',train],['unseen',test],['guarddata',JSON.parse(fs.readFileSync('guardweather.json'))]])fs.writeFileSync(label+'.json',JSON.stringify(weather.map(measure)))
