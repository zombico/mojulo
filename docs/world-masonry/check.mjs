import {registerMojuloLoader} from '../../control/scripts/register-loader.mjs'
import {writeFileSync} from 'node:fs'
import {views,routes} from '../world-alpha6/poses.mjs'
import {make,compile,moveJoint,svg} from './layout.mjs'
import {page} from './page.mjs'
import assert from 'node:assert/strict'
await registerMojuloLoader()
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
const records={}
const inspect={at:[-2.94,10],look:[-4.97,9,1.92],vfov:68}
let original
for(const name of ['field','move','running','ashlar']){
 const wall=make(name==='move'?'field':name)
 if(name==='move')moveJoint(wall,8,2,wall.rows[8].joints[2]+80)
 const stones=compile(wall)
 writeFileSync(name+'.svg',svg(wall))
 writeFileSync(name+'.json',JSON.stringify(wall,null,2))
 const bot=await openHoverBot(page(wall),{width:1536,height:1024,settleMs:5,timeoutMs:90000})
 try{
  const ledger=await bot.page.evaluate(()=>window.stoneLedger)
  assert.equal(Object.keys(ledger).length,stones.length)
  for(const stone of stones){
   const {outline,count}=ledger[stone.id]
   assert(count>0)
   assert.equal(outline.length,stone.points.length)
   for(const [i,[x,y]] of stone.points.entries()){
    const [east,up,z]=outline[i]
    assert(Math.abs(x-3570-(z-9)*1000*Math.hypot(1,.202))<.001)
    assert(Math.abs(y-(4.35-up)*1000)<.001)
    assert(Math.abs((east+3.2+.202*z)*1000+Math.min(19,(Math.max(...stone.points.map(p=>p[0]))-Math.min(...stone.points.map(p=>p[0])))*.13,(Math.max(...stone.points.map(p=>p[1]))-Math.min(...stone.points.map(p=>p[1])))*.13)-stone.depth)<.001)
   }
  }
  const record=records[name]={stones:stones.length,walks:[]}
  if(name==='field')original=ledger
  if(name==='move'){
   record.changed=Object.keys(ledger).filter(id=>JSON.stringify(original[id].outline)!==JSON.stringify(ledger[id].outline))
   assert.deepEqual(record.changed,['r9s2','r9s3'])
  }
  for(const [i,view] of [views[0],inspect].entries()){
   const {png,triangles}=await bot.teleport(view)
   writeFileSync(name+i+'.png',Buffer.from(png.split(',')[1],'base64'))
   record.triangles=triangles
   console.log(name,i,triangles)
  }
  for(const path of routes){
   const {report,samples}=await bot.fly({path,speed:1,dt:.1,render:false})
   const check=await bot.page.evaluate(s=>window.checkMesh(s),samples)
   assert.equal(check.failures+report.holes.length+report.steps.length,0)
   record.walks.push({...report,...check})
  }
 }finally{await bot.close()}
 writeFileSync('checked.json',JSON.stringify(records,null,2))
}
