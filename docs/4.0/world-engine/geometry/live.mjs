import fs from 'node:fs'
import {weave} from './fixtures/loom.mjs'
import {make} from './fixtures/engine.mjs'
import {test as rain} from './shelter.mjs'
import {test as view} from './open.mjs'
import {test as sound} from './sound.mjs'
import {test as rainDirect} from './fixtures/shelter/test.mjs'
import {test as viewDirect} from './fixtures/open/test.mjs'
import {test as soundDirect} from './fixtures/sound/test.mjs'

const request=JSON.parse(fs.readFileSync(0,'utf8'))
if(request.verify){
  // Independent full mesh path for the host.
  const w=request.weather
  const result=request.verify.map(code=>{
    const t=make([weave(code)],false).t
    const r=rainDirect(t,...w)
    return [r.left,r.middle,r.right,1320-viewDirect(t).blocked,soundDirect(t,w[2]).blockedRays]
  })
  console.log(JSON.stringify(result))
}else{
  const base=make([weave('000000000000')],false).t.slice()
  const parts=[base]
  for(let i=0;i<12;i++)for(let c of '12'){
    let code='0'.repeat(i)+c+'0'.repeat(11-i)
    parts.push(make([weave(code)],false).t.slice(base.length))
  }
  const views=parts.map(view)
  for(const w of request.weather){
    const rows=parts.map((t,i)=>[...rain(t,...w),views[i],sound(t,w[2])].map(n=>n.toString(16)))
    console.log(JSON.stringify(rows))
  }
}
