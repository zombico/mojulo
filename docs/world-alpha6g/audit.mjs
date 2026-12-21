import {registerMojuloLoader} from '../../control/scripts/register-loader.mjs'
import {writeFileSync} from 'node:fs'
import {page,poses} from './page.mjs'
await registerMojuloLoader()
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
const bot=await openHoverBot(page(),{width:768,height:512,settleMs:10,timeoutMs:90000})
try{
 const result=await bot.page.evaluate(async poses=>{
  const T=await import('three'),obs=cut.observer
  function select(q){
   __mojCapture.hover({...q,render:false})
   cut.select(q.pos)
   return cut.report().levels
  }
  cut.set('G')
  const path=[]
  for(let j=1;j<4;j++)for(let i=0;i<20;i++){
   const f=i/20,lerp=k=>poses[j][k].map((x,n)=>x+(poses[j+1][k][n]-x)*f)
   path.push({pos:lerp('pos'),look:lerp('look')})
  }
  const run=()=>path.map(q=>{
   const levels=select(q)
   return {levels,ms:obs.ms,rows:obs.signals}
  })
  const cold=run(),a=cut.report(),warm=run(),b=cut.report()
  if(a.builds!==b.builds||cold.some((v,i)=>v.levels!==warm[i].levels))throw Error('Replay mismatch')
  const counts={}
  for(const k of ['motion','shadow','outline','shape']){
   counts[k]=warm.flatMap(q=>q.rows).filter(r=>r.score>=120&&r.score-r[k]<120).length
  }
  const times=warm.map(q=>q.ms).sort((x,y)=>x-y)
  const q=poses[5],off=select(q)
  const d=28.625,y=1.625
  obs.contact=[d,y]
  const on=select(q),error=absDiff(cut.touch(d,y),cut.base(d,y))
  function absDiff(x,y){return Math.abs(x-y)*1000}
  const tile=cut.tiles[1],g=tile.mesh.geometry.clone(),{position:p,rise:r}=g.attributes
  for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+r.getX(i))
  const ray=new T.Raycaster(new T.Vector3(0,y,-d),new T.Vector3(-1,0,0))
  const hit=ray.intersectObject(new T.Mesh(g,tile.mesh.material))[0]
  const after=absDiff(hit.point.x,cut.touch(d,y))
  obs.contact=null
  const released=select(q)
  if(off!=='LLLLL'||on!=='LHLLL'||released!==off||after>.01||error<=10)throw Error(JSON.stringify({off,on,released,error,after}))
  obs.blend=true
  const weights=[poses[4],poses[5]].flatMap(q=>Array.from({length:4},()=>{select(q);return obs.weights[1]}))
  if(weights.join()!=='.25,.5,.75,1,.75,.5,.25,0'.split(',').map(Number).join())throw Error(weights)
  return {samples:warm.length,builds:a.builds,additional:b.builds-a.builds,medianMs:times[30],p95Ms:times[56],counts,
   transitions:warm.filter((w,i)=>!i||warm[i-1].levels!==w.levels).map(w=>w.levels),contact:{d,y,off,on,released,error,after},weights}
 },poses)
 console.log(result);writeFileSync('audit.json',JSON.stringify(result))
}finally{await bot.close()}
