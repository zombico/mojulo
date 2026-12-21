import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {registerMojuloLoader} from '../../control/scripts/register-loader.mjs'
await registerMojuloLoader()
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
import {sense,wake} from './select.mjs'
const paired=process.argv.includes('--paired')
const edges=paired||process.argv.includes('--edges')
const sparse=edges||process.argv.includes('--select')
const dir=paired?'paired':edges?'edges':sparse?'selected':'frames'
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
const audit=true, tags=[],plan=${sky('Bellwater.json')}, ledger=${JSON.stringify(ledger)},palette=${JSON.stringify(palette)}
${sky('shape.js').replace('tones.push(t)','tones.push(t);tags.push(group)')}
${['sculpt.js','world.js','walk.js'].map(sky).join('\n')}
${input('scene.js')}
</script>`
const bot=await openHoverBot(html,{width:960,height:540,settleMs:10,timeoutMs:30000})
try{
 const flight=await bot.fly({path:[[-10.35,-4.45],[-7.65,0],[4.55,0]],speed:'walk',dt:.25,render:false})
 console.log(flight.report)
 assert.equal(flight.report.holes.length,0)
 const poses=flight.samples.map(({at,heading,s},i)=>({at,heading,s,beat:Math.floor(i*5/flight.samples.length)}))
 const views=[],last={}
 for(const pose of poses){
   const {visible,eye,fringe}=await bot.teleport({...pose,render:false,probe:true})
   const reasons={}
   for(const mode in ledger){
     const now=sense({...pose,visible,fringe},ledger[mode][pose.beat])
     reasons[mode]=wake(now,last[mode],edges)
     last[mode]=now
   }
   views.push({...pose,eye,visible,fringe,reasons})
 }
 console.log(views.map(x=>x.visible.join('')).join(' '))
 mkdirSync(dir,{recursive:true})
 for(const [i,p] of views.entries()){
   for(const mode in ledger){
    if(sparse&&!p.reasons[mode]&&!(paired&&Object.values(p.reasons).some(Boolean)))continue
    const {jpg,triangles,calls}=await bot.teleport({...p,mode})
    write(dir+'/'+mode+i+'.jpg',Buffer.from(jpg.split(',')[1],'base64'))
    p[mode]={triangles,calls}
   }
   if(i%10===0)console.log(i,p.show)
 }
 write(paired?'paired.json':edges?'edges.json':sparse?'selected.json':'run.json',JSON.stringify({report:flight.report,views,ledger}))
}finally{await bot.close()}
