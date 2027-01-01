import {approach,fields} from './trial.mjs'
import {writeFileSync,existsSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.argv[2]||'/tmp/fl02'
const rows=['pilot,wind,mode,outcome,seconds,x_m,offset_m,max_offset_m,sink_mps,drift_mps,nose_deg,bank_deg,speed_mps,missed']
const pilots=[]
for(const author of ['tide','cirrus','ember']){
 const load=async tag=>(await import('./'+author+'-'+tag+'.mjs')).default
 const [first,final,contrast]=await Promise.all(['first','final','contrast'].map(load))
 const fixed=fields.slice(0,2).map(field=>approach.run(field,final.play))
 const flights=fields.map((field,i)=>{
  const run=(play,tape)=>approach.run(field,play,tape)
  const reactive=run(final.play)
  const modes={final:reactive,contrast:run(contrast.play),first:run(first.play),
   locked:run(null,reactive.inputs.map(([a,b,c])=>[a,b,c,0])),calm:run(null,fixed[0].inputs),north:run(null,fixed[1].inputs)}
  if(i<2)assert.deepEqual(modes[i?'north':'calm'],reactive)
  for(const [mode,r] of Object.entries(modes)){
   const sim=approach.open(field)
   for(const pad of r.inputs){
    const a=sim.see(),old=sim.drift.slice()
    sim.step(pad)
    const b=sim.see()
    assert(Math.abs((b.x-a.x)/a.dt-b.vx)<1e-8&&Math.abs((b.y-a.y)/a.dt-b.vy)<1e-8)
    assert(Math.abs((sim.drift[1]-old[1])/a.dt-a.windY)<1e-8)
    assert(Math.abs(Math.hypot(b.vx-a.windX,b.vy-a.windY)-b.speed*Math.cos(b.pitch))<1e-8)
   }
   const {inputs,...expected}=r
   assert.deepEqual(sim.result,expected)
   const {seconds,x,y,peak,sink,vy,nose,roll,speed}=r
   rows.push([author,['calm','north','south','gust'][i],mode,r.outcome,...[seconds,x,y,peak,sink,vy,nose,roll,speed].map(v=>v.toFixed(3)),r.missed.join('|')].join(','))
  }
  assert.equal(modes.locked.tick,reactive.tick)
  assert.equal(modes.calm.tick,fixed[0].tick)
  if(i===1||i===2)assert(Math.abs(modes.calm.y-(i===1?-6:6)*fixed[0].seconds)<1e-6)
  return modes
 })
 const names=Object.fromEntries(Object.entries({first,final,contrast}).map(([k,{title,intent}])=>[k,{title,intent}]))
 pilots.push({author,names,flights})
}
const table=rows.join('\n')+'\n'
const fixture=new URL('results.csv',import.meta.url)
if(existsSync(fixture))assert.equal(table,readFileSync(fixture,'utf8'))
writeFileSync(out+'/results.csv',table)
writeFileSync(out+'/data.json',JSON.stringify({pilots,fields}))
console.log('replayed',rows.length-1,'landings')
