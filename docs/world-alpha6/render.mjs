import {views,routes} from "./poses.mjs"
import {registerMojuloLoader} from '../../control/scripts/register-loader.mjs'
import {writeFileSync} from 'node:fs'
import {page} from './page.mjs'
await registerMojuloLoader()
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
const stage=Number(process.argv[2]??1)
const bot=await openHoverBot(page(stage),{width:1536,height:1024,settleMs:20,timeoutMs:30000})
try{
 for(const [i,q] of (process.env.ROUTES_ONLY?[]:views).entries()){
  const {png,eye,calls,triangles}=await bot.teleport(q)
  console.log(i,eye,calls,triangles)
  writeFileSync('pass'+stage+'-'+i+'.png',Buffer.from(png.split(',')[1],'base64'))
 }
 if(stage===2)for(const path of routes){
  const {report,samples}=await bot.fly({path,speed:1,dt:.1,render:false})
  console.log(JSON.stringify(report))
  const test=await bot.page.evaluate(s=>window.checkMesh(s),samples)
  console.log(JSON.stringify(test))
  if(test.failures)process.exitCode=1
  if(report.holes.length||report.steps.length)throw Error("Route failed")
 }
}finally{await bot.close()}
