import {approach,approachField} from './trial.mjs'
import {writeFileSync,existsSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const rows=['pilot,mode,start_s,contact_s,crosswind_mps,offset_m,drift_mps,precision,missed']
for(const name of ['tide','cirrus','ember']){
 for(const tag of ['final','contrast']){
  const {play}=(await import('./'+name+'-'+tag+'.mjs')).default
  let hits=0,max=0
  const failures={}
  for(let start=0;start<24;start++){
   const field=approachField({from:20,speed:5,gust:4,start})
   const r=approach.run(field,play)
   assert(r.landed)
   const dy=approach.airAt(field.air,r.seconds)[1]
   assert.equal(dy,approach.airAt({...field.air,start:0},r.seconds+start)[1])
   rows.push([name,tag,start,...[r.seconds,dy,r.y,r.vy].map(x=>x.toFixed(3)),+r.precision,r.missed.join('|')].join(','))
   hits+=r.precision
   max=Math.max(max,Math.abs(r.vy))
   for(const reason of r.missed)failures[reason]=(failures[reason]||0)+1
  }
  console.log(name,tag,hits,max.toFixed(2),failures)
 }
}
const text=rows.join('\n')+'\n',fixture=new URL('timing.csv',import.meta.url)
if(existsSync(fixture))assert.equal(text,readFileSync(fixture,'utf8'))
writeFileSync(process.argv[2]+'/timing.csv',text)
