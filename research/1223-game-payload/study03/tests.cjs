const fs=require('fs'),assert=require('node:assert/strict')
const field=fs.readFileSync('field.js','utf8'),policies=fs.readFileSync('policies.js','utf8')
function run(seed,mode){
 const s=init(seed),m={}
 if(seed>=19001){for(let [i,mark] of s.marks.entries()){let a=Math.atan2(mark.y,mark.x)+.25*Math.sin(seed*3.171+i*7.99);mark.x=6.45*Math.cos(a);mark.y=6.45*Math.sin(a)}s.hero.x=s.marks[0].x;s.hero.y=s.marks[0].y}
 let seen=0,blocked=0,blind=0,longest=0,simultaneous=0,offAxis=0,when=[]
 while(!s.end&&s.t<1440){
 const v=view(s),h=s.hero,o=s.other
 const dir=Math.atan2(o.y-h.y,o.x-h.x),inArc=Math.cos(dir-h.angle)>=Math.cos(50*Math.PI/180)
 const occluded=v.pillars.some(c=>!clearLine(h,o,c))
 assert.equal(!!v.other,inArc&&(open||!occluded))
 if(occluded)blocked++
 if(v.other){seen++;blind=0}else longest=Math.max(longest,++blind)
 const p=choose(v,m,mode),a=s.shot
 if(Math.hypot(p.lx,p.ly)>.15&&Math.hypot(p.rx,p.ry)>.15){
 simultaneous++
 if(p.rx*p.lx+p.ry*p.ly<0)offAxis++
 }
 tick(s,p)
 if(s.shot>a)when.push(s.t)
 }
 return {seed,mode,seen,blocked,longest,simultaneous,offAxis,when,shot:s.shot,t:s.t,end:s.end}
}
let out=[]
for(const base of [8801,19001])for(const open of [false,true]){
 const code=open?field.replace('||s.pillars.some(c=>!clearLine(h,o,c))',''):field
 if(open)assert.notEqual(field,code)
 const simulate=Function('assert','open',code+'\n'+policies+'\nreturn '+run.toString())(assert,open)
 for(const mode of [0,1,2,3,4,5,6]){
 let rows=Array.from({length:128},(_,i)=>simulate(base+i,mode))
 const ok=rows.filter(x=>x.shot===3)
 const total=k=>rows.reduce((a,x)=>a+x[k],0)
 console.log(open,mode,ok.length,total('shot'),Math.round(total('seen')*100/total('t')),Math.round(total('blocked')*100/total('t')),Math.round(total('offAxis')*100/total('simultaneous')),ok.length&&Math.round(ok.reduce((a,x)=>a+x.t,0)/ok.length))
 out.push({base,open,mode,rows})
 }
}
fs.writeFileSync('results.json',JSON.stringify(out))
