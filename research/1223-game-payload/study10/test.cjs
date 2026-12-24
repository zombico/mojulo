const fs=require('fs')
const load=n=>Function(fs.readFileSync(n+'.js','utf8')+'\nreturn {init,tick,demo,forecast}')()
const empty={lx:0,ly:0,a:false,b:false,x:false,y:false}
const original=load('original')
function run(g,kind,offset,opt){
 const s=g.init(),trace=[],tape=[]
 if(opt)Object.assign(s,{hero:{x:0,z:265,y:-15.9+opt.up},stage:2,gate:8,...opt})
 let brake,brakeTick,rest
 for(let t=0;t<1800&&s.status==='play';t++){
  let p=g.demo(s,t)
  if(kind==='idle')p=empty
  if(kind==='replay')p=reference.tape[t]||empty
  if(opt)p={...empty,b:true}
  if(t>=offset&&t<offset+18)p={...empty,lx:kind==='turn'?1:0}
  if(p.b&&!brake){brake=[s.hero.x,s.hero.z,s.vx,s.vz,...g.forecast(s)];brakeTick=t}
  tape.push({...p})
  g.tick(s,p)
  trace.push([s.hero.x,s.hero.y,s.hero.z,s.vx,s.vy,s.vz,s.up,s.light,s.stage,s.gate,s.wait,s.status])
  if(brake&&!rest&&Math.hypot(s.vx,s.vz)<1e-9)rest=t+1
  if(opt&&rest)break
 }
 return {status:s.status,t:s.t,z:s.hero.z,x:s.hero.x,light:s.light,brake,brakeTick,rest,trace,tape}
}
const reference=run(original,'demo')
let cases=[['demo'],['idle'],['replay']]
for(let k of ['turn','release'])for(let i=1;i<=20;i++)cases.push([k,60*i])
for(let vx of [-6,-3,0,3,6])for(let vz of [-5,0,4,8,12])for(let up of [0,1])cases.push(['stop',undefined,{vx,vz,up}])
let out={}
for(let n of ['original','broken','forecastOnly','repaired','split']){
 if(!fs.existsSync(n+'.js'))continue
 let g=load(n)
 out[n]=cases.map(c=>{
 let {trace,tape,...r}=run(g,...c),base=run(original,...c).trace
 let d=trace.findIndex((v,i)=>!base[i]||v.some((x,j)=>typeof x==='number'?!(Math.abs(x-base[i][j])<=1e-8):x!==base[i][j]))
 if(d<0&&base.length!==trace.length)d=trace.length
 return {case:c,...r,match:d<0,firstDifference:d<0?null:d+1}
 })
 let a=out[n]; console.log(n,a[0],a.filter(x=>x.match).length,a.slice(3,43).filter(x=>x.status==='won').length,a.slice(43).filter(x=>x.match).length)
}
fs.writeFileSync('results.json',JSON.stringify(out,null,1))
for(let n of Object.keys(out)){
 let g=load(n),a=out[n],stops=a.slice(43),errors=stops.map(v=>Math.hypot(v.brake[4]-v.x,v.brake[5]-v.z))
 let same=0
 for(let c of cases.slice(3,43)){
 let b=run(original,...c),s=g.init()
 for(let p of b.tape)g.tick(s,p)
 if(Math.hypot(s.hero.x-b.x,s.hero.z-b.z)<1e-8&&s.status===b.status&&s.light===b.light)same++
 }
 console.log(n,'same inputs',same,'max error',Math.max(...errors),'same win/loss',a.filter((v,i)=>v.status===out.original[i].status).length,'tick changes',Array.from(new Set(a.slice(3,43).map((v,i)=>v.brakeTick-out.original[i+3].brakeTick))))
}
