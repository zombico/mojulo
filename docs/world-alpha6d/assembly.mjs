// Follow-up diagnostic, designed after the blind pass. Read the actual course
// blanks before aperture cuts. Authorize a sample only when two lookers agree
// on a built assembly and the region intersects the 6C station façade.
import {registerMojuloLoader} from '../../control/scripts/register-loader.mjs'
import {scope} from '../world-alpha6c/scope.mjs'
import {page,source} from './page.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const read=name=>JSON.parse(readFileSync(name+'.json'))
const notes=JSON.parse(source('findings.json'))
const [l,t,r,b]=scope.facade.rect
const triggers=read('ledger').results.filter(({id,box:[x,y,u,v],checks})=>
 x<r&&u>l&&y<b&&v>t&&notes.find(n=>n.id===id).tags.includes('masonry')&&
 checks.some(c=>c.key==='rhythm')&&checks.some(c=>c.key==='relief'&&c.gains)).map(c=>c.id)
if(!triggers.length)throw Error('No masonry diagnostic requested')
await registerMojuloLoader()
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
const out={triggers}
for(const id of 'FG'){
 const html=page(id,read('attention')).replace('function block(l,r0,a,b){',
 'if(near)(window.blanks??=[]).push([i,j,hi-lo,depth]);function block(l,r0,a,b){')
 const bot=await openHoverBot(html,{width:1536,height:1024,timeoutMs:90000})
 try{
  const blanks=await bot.page.evaluate(()=>window.blanks)
  const range=k=>[Math.min,Math.max].map(fn=>Math.round(fn(...blanks.map(a=>a[k]))*1000))
  out[id]={rows:new Set(blanks.map(a=>a[0])).size,samples:blanks.length,heightMm:range(2),depthMm:range(3)}
 }finally{await bot.close()}
}
console.log(out)
writeFileSync('assembly.json',JSON.stringify(out,null,2))
