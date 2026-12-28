// Reference graph closure. One row per pad. No submitted code is used.
export function flood(o,pads){
 const {stones,reach,speed}=o
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const link=(a,b)=>dist(a,b)>reach?Infinity:dist(a,b)/speed
 const D=pads.map(a=>pads.map(b=>link(a,b)))
 for(let k=0;k<pads.length;k++)for(let i=0;i<pads.length;i++)for(let j=0;j<pads.length;j++)
  D[i][j]=Math.min(D[i][j],D[i][k]+D[k][j])
 let when=pads.map((b,j)=>Math.min(...stones.flatMap(a=>pads.map((p,i)=>a.at+link(a,p)+D[i][j]))))
 return when
}
export function reference(o){
 const list=[o.pads,...o.sites.map(a=>[...o.pads,a])]
 const times=list.map(ps=>flood(o,ps))
 const counts=times.map(t=>t.slice(0,o.pads.length).filter(x=>x<=o.deadline).length)
 const winner=counts.indexOf(Math.max(...counts)),pads=list[winner],at=times[winner]
 const events=[...o.stones,...pads.map((p,i)=>({...p,at:at[i]}))].filter(s=>s.at<=o.t)
 const rings=events.filter(s=>o.t<=s.at+o.reach/o.speed).map(s=>({...s,r:(o.t-s.at)*o.speed}))
 const rise=(x,y)=>events.reduce((h,s)=>{
   const d=Math.hypot(s.x-x,s.y-y)
   const u=(o.t-(s.at+d/o.speed))/.9
   return (d<=o.reach&&u>=0&&u<=1)?h+(.1-.055*d/o.reach)*(1-u)**2*Math.cos(3*Math.PI*u):h
 },0)
 return {choice:winner-1,counts,rings,lit:at.map(t=>t<=o.t?t:null),rise}
}
export function layouts(){
 let seed=280912
 const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const line=a=>a.map(x=>({x,y:0}))
 let jobs=[]
 for(let k=0;k<96;k++){
  let p=()=>({x:r()*14-1,y:r()*10-1})
  let pads=Array.from({length:(k*7)%25},p),stones=Array.from({length:k%6},()=>({...p(),at:r()*3}))
  let sites=Array.from({length:k%8+1},p)
  if(k%3===0&&pads.length>1)pads[1]={...pads[0]}
  if(k%4===0)sites.reverse()
  if(k%5===0&&sites.length>1)sites[1]={...sites[0]}
  jobs.push({pads,stones,sites,speed:1+r()*4,reach:1+r()*4,deadline:r()*9})
 }
 for(let i=0;i<40;i++){
  const s=i%4+1,d=i%2?1:2
  let o={pads:line([1,3,4,5,5,7,8,9,11].map(x=>x*d)),stones:[{x:0,y:0,at:0}],sites:line([10,6,2,2,0,13].map(x=>x*d)),speed:s,reach:d,deadline:[0,2,4,10,51][i%5]}
  if(i%3===0)o.stones.unshift({x:12*d,y:0,at:1})
  if(i%7===0)o.stones.push({...o.stones[0]})
  if(i%4===0)o.pads.reverse()
  jobs.push(o)
 }
 return jobs
}
