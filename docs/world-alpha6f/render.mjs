import {registerMojuloLoader} from '../../control/scripts/register-loader.mjs'
import {writeFileSync} from 'node:fs'
import {routes} from '../world-alpha6/poses.mjs'
import {page,poses} from './page.mjs'
await registerMojuloLoader()
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
const bot=await openHoverBot(page(),{width:1536,height:1024,settleMs:10,timeoutMs:90000})
const data={}
try{
 for(const id of process.argv[2]??'EABCD'){
  data[id]=[]
  for(const [i,q] of poses.entries()){
   await bot.page.evaluate(([m,w])=>{cut.set(m);cut.resize(w)},[id,i?768:1536])
   const {png,triangles,calls}=await bot.teleport(q)
   writeFileSync(id+i+'.png',Buffer.from(png.split(',')[1],'base64'))
   const r=await bot.page.evaluate(()=>cut.report())
   console.log(id+i,triangles,r.levels)
   data[id].push({...r,triangles,calls})
  }
  writeFileSync('frames.json',JSON.stringify(data))
 }
 const walks=[]
 for(const path of [[...routes[0],...poses.slice(3).map(p=>p.pos.slice(0,2))],routes[1],poses.map(p=>p.pos.slice(0,2))]){
  const {report,samples}=await bot.fly({path,speed:1,dt:.1,render:false})
  const test=await bot.page.evaluate(s=>{
   const gaps=s.filter(p=>p.at[1]>=22).flatMap(({at:[x,d]})=>Array.from({length:31},(_,j)=>x-cut.touch(d,j*.061)))
   return {...checkMesh(s),gap:gaps.length?Math.min(...gaps):null}
  },samples)
  walks.push({...report,...test});console.log(test)
 }
 writeFileSync('walks.json',JSON.stringify(walks))
}finally{await bot.close()}
