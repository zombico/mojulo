import {registerMojuloLoader} from '../../control/scripts/register-loader.mjs'
import {writeFileSync} from 'node:fs'
import {page,poses} from './page.mjs'
await registerMojuloLoader()
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
const bot=await openHoverBot(page(),{width:1536,height:1024,settleMs:10,timeoutMs:90000})
const frames={}
try{
 for(const mode of 'GDEF'){
  for(const [i,q] of poses.entries()){
   await bot.page.evaluate(([m,w])=>{cut.set(m);cut.resize(w)},[mode,i?768:1536])
   const {png,triangles,calls}=await bot.teleport(q)
   const key=mode+i
   writeFileSync(key+'.png',Buffer.from(png.split(',')[1],'base64'))
   const r=await bot.page.evaluate(()=>({...cut.report(),signals:cut.observer.signals,ms:cut.observer.ms}))
   frames[key]={triangles,calls,levels:r.levels,...(mode==='G'?{signals:r.signals,ms:r.ms,bytes:r.geometryBytes}:{})}
   console.log(key,triangles,r.levels)
   writeFileSync('captures.json',JSON.stringify(frames))
  }
 }
}finally{await bot.close()}
