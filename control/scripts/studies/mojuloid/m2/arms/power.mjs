import {readFileSync as read,writeFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {run} from '../torso/power.mjs'
const dir='out/arms/'
const results=[]
for(const file of readdirSync(dir).filter(f=>/^(oem|ref)-\d+-\d+-[12]\.json$/.test(f))){
  const row=JSON.parse(read(dir+file))
  const {axes,dt,push,oem,name}=row
  const buf=read(dir+name+'.bin')
  const n=axes.length,data=[]
  assert.equal(buf.length%(16*n),0)
  for(let i=0;i<buf.length;i+=16*n){
    const sample=Array.from({length:2*n},(_,j)=>buf.readDoubleLE(i+j*8))
    data.push([sample.slice(0,n),sample.slice(n)])
  }
  const input={axes,dt,data}
  function replay(v,loss=.025,drives=oem,keep=false){
    const {trace,...r}=run(input,v,push,loss,drives)
    if(keep)row.trace=trace
    return {...r,avgW:r.sourceWh*3600/r.seconds,armW:r.armJ/r.seconds}
  }
  row.nominal=replay(48.1,.025,oem,dt===.002)
  row.low=replay(36)
  row.hot=replay(48.1,.05)
  row.normalized=oem?row.nominal:replay(48.1,.025,true)
  row.pass=row.stable&&row.rated&&!row.nominal.flags.length
  if(dt!==.002)delete row.frames
  results.push(row)
}
assert.equal(results.length,36)
writeFileSync(dir+'results.json',JSON.stringify(results))
