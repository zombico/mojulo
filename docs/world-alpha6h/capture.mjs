import {registerMojuloLoader} from '../../control/scripts/register-loader.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {page} from './page.mjs'
await registerMojuloLoader()
const runs=JSON.parse(readFileSync('trace.json'))
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
const bot=await openHoverBot(page(),{width:768,height:512,settleMs:10,timeoutMs:120000})
try{
 for(const [j,r] of runs.entries()){
  const ids=new Set([r.fixed.worst,...r.truth.flatMap((t,i)=>t===r.adaptive.log[i].mask?[]:[i])])
  for(const i of ids){
   const masks=new Set([r.truth[i],r.adaptive.log[i].mask,r.fixed.log[i].mask])
   for(const mask of masks){
    const name=j+'-'+i+'-'+mask
    await bot.page.evaluate(m=>{cut.resize(768);cut.set('G');cut.observer.override=Array.from(m,c=>Number(c==='H'))},mask)
    const {png}=await bot.teleport(r.frames[i])
    writeFileSync(name+'.png',Buffer.from(png.split(',')[1],'base64'))
    console.log(name)
   }
  }
 }
}finally{await bot.close()}
