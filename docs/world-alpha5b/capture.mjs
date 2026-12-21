import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {registerMojuloLoader} from '../../control/scripts/register-loader.mjs'
await registerMojuloLoader()
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
export function bellwaterPage({seatPosts=false}={}){
const input=name=>read(new URL(name,import.meta.url),'utf8')
const study=fileURLToPath(new URL('../world-alpha5/performance.py',import.meta.url))
const results=JSON.parse(execFileSync('python3',[study]))
assert(results.show.published&&!results.draft.published)
const ledger={show:[],draft:[]}
results.visible.forEach(([id,t,,v],j)=>{
  for(const key in ledger)(ledger[key][t-18]??={})[id]=key==='show'?v:results.draft.preview[j]
})
const {palette}=JSON.parse(input('../world-alpha5/direction.json'))
const sky=name=>input('../cosmos-composition/sky/s19/'+name)
const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const vendor=name=>process.env.THREE_BUILD
 ? read(process.env.THREE_BUILD+'/'+name+'.js','utf8').replaceAll('./three.core.js','./three.core.min.js')
 : input('../../control/public/vendor/three/'+name+'.min.js')
const imports={core:data(vendor('three.core')),three:data(vendor('three.module').replaceAll('./three.core.min.js','core'))}
const html=`<!doctype html><body style="margin:0"><script type=importmap>${JSON.stringify({imports})}</script>
<script type=module>
import * as T from 'three'
const audit=true, seatPosts=${!!seatPosts}, tags=[],plan=${sky('Bellwater.json')}, ledger=${JSON.stringify(ledger)},palette=${JSON.stringify(palette)}
${sky('shape.js').replace('tones.push(t)','tones.push(t);tags.push(group)')}
${['sculpt.js','world.js','walk.js'].map(sky).join('\n')}
${input('scene.js')}
</script>`
return {html,ledger}
}
export async function openBellwater(options){
const {html,ledger}=bellwaterPage(options)
const bot=await openHoverBot(html,{width:960,height:540,settleMs:10,timeoutMs:30000})
return {bot,ledger}
}
