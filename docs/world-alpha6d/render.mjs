import {registerMojuloLoader} from '../../control/scripts/register-loader.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import {views,routes} from '../world-alpha6/poses.mjs'
import {page} from './page.mjs'
import {plan} from '../world-alpha6c/scope.mjs'
await registerMojuloLoader()
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
const cameras=[...views,{at:[-2.94,10],look:[-4.97,9,1.92],vfov:55}]
for(const id of process.argv.slice(2)){
 const scores=['F','G'].includes(id)?JSON.parse(readFileSync('attention.json')):null
 const report={id,...plan('F',scores),shots:[],walks:[]}
 const bot=await openHoverBot(page(id,scores),{width:1536,height:1024,settleMs:10,timeoutMs:90000})
 try{
  for(const i of (process.env.TEST?'0,5':'0,1,2,3,4,5').split(',').map(Number)){
   const start=performance.now()
   const {png,eye,calls,triangles}=await bot.teleport(cameras[i])
   const ms=Math.round(performance.now()-start)
   report.shots.push({i,eye,calls,triangles,ms})
   console.log(id,i,ms,triangles)
   writeFileSync(id+i+'.png',Buffer.from(png.split(',')[1],'base64'))
  }
  if(!process.env.TEST)for(const path of routes){
   const {report:walk,samples}=await bot.fly({path,speed:1,dt:.1,render:false})
   const check=await bot.page.evaluate(s=>window.checkMesh(s),samples)
   report.walks.push({...walk,...check})
   if(check.failures||walk.holes.length||walk.steps.length)throw Error(JSON.stringify(report.walks))
  }
  if(!process.env.TEST)writeFileSync(id+'.json',JSON.stringify(report,null,2))
 }finally{await bot.close()}
}
