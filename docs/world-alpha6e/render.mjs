import {registerMojuloLoader} from '../../control/scripts/register-loader.mjs'
import {writeFileSync} from 'node:fs'
import {views,routes} from '../world-alpha6/poses.mjs'
import {page} from './trial.mjs'
await registerMojuloLoader()
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
for(const id of process.argv.slice(2)){
 const bot=await openHoverBot(page(id==='turn'?'base':id),{width:1536,height:1024,settleMs:10,timeoutMs:90000})
 try{
  const cameras=[id==='turn'?{pos:[0,0,1.72],heading:Math.PI/2-.075}:views[0]]
  if(id==='base')cameras.push({pos:[.15,0,1.72]})
  if(id==='trial')cameras.push(...views.slice(1),{at:[-2.94,10],look:[-4.97,9,1.92],vfov:55})
  for(const [i,cam] of cameras.entries()){
   const {png,triangles}=await bot.teleport(cam)
   const name=i===0?id:id==='base'?'shift':'trial'+i
   writeFileSync(name+'.png',Buffer.from(png.split(',')[1],'base64'))
   console.log(name,triangles)
  }
  if(id==='trial'){
   const reports=[]
   for(const path of routes){
    const {report,samples}=await bot.fly({path,speed:1,dt:.1,render:false})
    const test=await bot.page.evaluate(s=>window.checkMesh(s),samples)
    reports.push({...report,...test})
    if(test.failures||report.holes.length||report.steps.length)throw Error(JSON.stringify(reports))
   }
   writeFileSync('walks.json',JSON.stringify(reports))
  }
 }finally{await bot.close()}
}
