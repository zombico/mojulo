import {readFileSync as read,writeFileSync as save} from 'node:fs'
import {bellwaterPage} from '../world-alpha5b/capture.mjs'
import {resolveStyle} from '../world-alpha5d/style.mjs'
import style from '../world-alpha5d/v2.json' with {type:'json'}
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
const cal=JSON.parse(read('calibration.json'))
const {html}=bellwaterPage({seatPosts:true})
const src=read(new URL('registration.js',import.meta.url),'utf8')
const bot=await openHoverBot(html.replace(/<\/script>$/,()=>src+'\n</script>'),{width:1536,height:1024,settleMs:0,timeoutMs:30000})
try{
 const capture=async(name,q)=>{
  const src=await bot.page.evaluate(spec=>window.__mojCapture.register(spec),q)
  save(name+'.png',Buffer.from(src.split(',')[1],'base64'))
 }
 save('paths.json',JSON.stringify(await bot.page.evaluate(()=>window.__mojCapture.paths),null,1)+'\n')
 const light=resolveStyle(style,'camera',1)
 for(const key of ['start','fit'])await capture(key,{...cal[key],light})
 await capture('plan',{plan:true,light})
 await capture('rain',{...cal.fit,light,rain:true})
}finally{await bot.close()}
