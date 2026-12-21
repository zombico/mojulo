import {registerMojuloLoader} from '../../control/scripts/register-loader.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {page} from './page.mjs'
await registerMojuloLoader()
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
const results=process.env.EXTRA?JSON.parse(readFileSync('times.json')):{}
const values=JSON.parse(readFileSync('attention.json'))
for(const id of (process.env.EXTRA||'ACEDBF')){
 const html=page(id,values).replace('renderer.setSize(1536,1024)','renderer.setSize(768,512)')
 const bot=await openHoverBot(html,{width:768,height:512,settleMs:10,timeoutMs:90000})
 try{
  const times=await bot.page.evaluate(()=>{
   const gl=document.querySelector('canvas').getContext('webgl2')
   const draw=()=>{
    const t=performance.now()
    window.__mojCapture.hover({pos:[0,0,1.72],live:true})
    gl.readPixels(384,256,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    return Math.round(performance.now()-t)
   }
   draw()
   return [draw(),draw(),draw()]
  })
  results[id]=times
  console.log(id,times)
 }finally{await bot.close()}
}
writeFileSync('times.json',JSON.stringify(results))
