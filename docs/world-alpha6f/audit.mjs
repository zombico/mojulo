import {registerMojuloLoader} from '../../control/scripts/register-loader.mjs'
import {writeFileSync} from 'node:fs'
import {page,poses} from './page.mjs'
await registerMojuloLoader()
const {openHoverBot}=await import('../../control/lib/graph/scene/hover-bot.js')
const bot=await openHoverBot(page(),{width:768,height:512,settleMs:10,timeoutMs:90000})
try{
 const result=await bot.page.evaluate(async poses=>{
  const T=await import('three')
  cut.resize(768)
  const walk=()=>{for(const q of poses)cut.select(q.pos);return cut.report()}
  const first=walk(),again=walk()
  cut.set('D');cut.select(poses[0].pos)
  let maxError=0,hits=0,seamError=0
  for(const [index,t] of cut.tiles.entries()){
   const geo=t.high.clone(),{position:p,rise:r}=geo.attributes
   for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+r.getX(i))
   const mesh=new T.Mesh(geo,t.mesh.material)
   for(let j=0;j<24;j++){
    const d=t.d+.07+3.8*((j*13)%24)/24,y=.03+j*.23
    const ray=new T.Raycaster(new T.Vector3(0,y,-d),new T.Vector3(-1,0,0))
    const hit=ray.intersectObject(mesh)[0]
    if(hit){hits++;maxError=Math.max(maxError,Math.abs(cut.touch(d,y)-hit.point.x))}
   }
   if(index){
    const prev=cut.tiles[index-1].high.attributes
    for(let j=0;j<=96;j++){
     const i=j*65
     seamError=Math.max(seamError,Math.abs(p.getX(i)-prev.position.getX(i+64)-prev.rise.getX(i+64)))
     const l=t.low.attributes.position,k=Math.min(23,Math.floor(j/4)),a=j/4-k
     seamError=Math.max(seamError,Math.abs(t.high.attributes.position.getX(i)-l.getX(k*17)*(1-a)-l.getX(k*17+17)*a))
    }
   }
   geo.dispose()
  }
  const gl=cut.renderer.getContext(),pixel=new Uint8Array(4)
  const times={}
  for(const i of [0,3]){
   const row=times[i]={D:[],E:[]}
   for(const m of 'DEDEEDDE'){
    cut.set(m)
    const start=performance.now()
    __mojCapture.hover({...poses[i],live:true})
    gl.readPixels(384,256,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    row[m].push(Math.round(performance.now()-start))
   }
   for(const a of Object.values(row))a.shift()
  }
  return {hits,maxError,seamError,first,again,times}
 },poses)
 console.log(result)
 if(result.hits!==120||result.maxError>.00001||result.seamError>.00001||result.first.builds!==result.again.builds)throw Error('Surface audit failed')
 writeFileSync('audit.json',JSON.stringify(result))
}finally{await bot.close()}
