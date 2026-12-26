// Three independent submissions, renamed for replay.
function M(s,r){
 const mean=r.map(([a,b])=>(a+b)/2)
 function value(i){
  const [a,b]=r[i],fallback=Math.max(s,mean[1-i])
  if(fallback>=b)return fallback
  if(fallback<=a)return mean[i]
  return fallback+(b-fallback)**2/(2*(b-a))
 }
 return value(1)>value(0)?1:0
}
function N(s,r){
 function value(i){
  const [a,b]=r[i],[c,d]=r[1-i]
  const t=Math.max(s,(c+d)/2)
  if(t>=b)return t
  if(t<=a)return (a+b)/2
  return t+(b-t)**2/(2*(b-a))
 }
 return value(1)>value(0)?1:0
}
function O(s,r){
 function value(i){
  const [a,b]=r[i],[c,d]=r[1-i]
  const t=Math.max(s,(c+d)/2)
  if(t>=b)return t
  if(t<=a)return (a+b)/2
  return t+(b-t)**2/(2*(b-a))
 }
 return value(1)>value(0)?1:0
}
const mean=([a,b])=>(a+b)/2,width=([a,b])=>b-a
// For integer endpoints and safe values, each half-unit interval
// contains a linear payoff. Its midpoint gives the exact average.
function audit(s,r,i){
 const [a,b]=r[i],t=Math.max(s,mean(r[1-i]))
 if(a===b)return Math.max(t,a)
 let sum=0
 for(let x=a+.25;x<b;x+=.5)sum+=Math.max(t,x)
 return sum/(2*(b-a))
}
const ranges=[]
for(let a=0;a<=10;a++)for(let b=a;b<=10;b++)ranges.push([a,b])
let ties=0,decisive=0,lower=0,narrow=0,matched=0,flip=0,reverse=0
const rules={M,N,O,mean:(s,r)=>+(mean(r[1])>mean(r[0])),width:(s,r)=>+(width(r[1])>width(r[0])),ceiling:(s,r)=>+(r[1][1]>r[0][1])}
const scores=Object.fromEntries(Object.keys(rules).map(k=>[k,0]))
for(const a of ranges)for(const b of ranges){
 const r=[a,b],seen=new Set()
 for(let s=0;s<=10;s++){
  const diff=audit(s,r,1)-audit(s,r,0)
  if(Math.abs(diff)<1e-10){ties++;continue}
  const i=+(diff>0),j=1-i
  seen.add(i);decisive++
  if(mean(r[i])<mean(r[j]))lower++
  if(width(r[i])<width(r[j]))narrow++
  if(mean(r[i])<mean(r[j])&&width(r[i])>width(r[j]))matched++
  if(mean(r[i])>mean(r[j])&&width(r[i])<width(r[j]))reverse++
  for(const [k,f] of Object.entries(rules))scores[k]+=+(f(s,r)===i)
 }
 if(seen.size===2)flip++
}
console.log({decisive,ties,lower,narrow,matched,reverse,flip,scores})
for(const s of [0,60]){
 const r=[[50,70],[0,66]]
 console.log(s,[0,1].map(i=>audit(s,r,i)),[M,N,O].map(f=>f(s,r)))
}
