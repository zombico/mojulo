import {worlds,input} from '../model.mjs'
import {readFileSync} from 'node:fs'
let seed=712509
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),close=(x,y)=>x===y||(x!==null&&y!==null&&Math.abs(x-y)<1e-8)
function oracle({stones,pads,speed,reach}){
 const path=(a,b)=>d(a,b)<=reach?d(a,b)/speed:Infinity
 const table=pads.map(a=>pads.map(b=>path(a,b)))
 for(let k=0;k<pads.length;k++)for(let i=0;i<pads.length;i++)for(let j=0;j<pads.length;j++)
 table[i][j]=Math.min(table[i][j],table[i][k]+table[k][j])
 return pads.map((p,i)=>Math.min(...stones.flatMap(s=>pads.map((a,j)=>s.at+path(s,a)+table[j][i]))))
}
const layouts=[input,{pads:[{x:3,y:0},{x:0,y:0},{x:0,y:0},{x:6,y:0},{x:9.01,y:0}],stones:[{x:0,y:0,at:0}],speed:3,reach:3}]
for(let n=0;n<120;n++){
 const pt=()=>({x:rand()*16,y:rand()*12})
 const pads=Array.from({length:n%19},pt)
 if(n%5===0&&pads.length>1)pads[0]={...pads[1]}
 layouts.push({pads,stones:Array.from({length:n%5},()=>({...pt(),at:rand()*3})),reach:.5+rand()*6,speed:1+rand()*6})
}
function evaluate(fn){
 const results={}
 function check(k,ok){const a=results[k]??={checks:0,failures:0};a.checks++;if(!ok)a.failures++}
 for(let i=0;i<90;i++){
  const speed=.7+rand()*5,reach=1+rand()*6,x=reach*rand(),at=rand(),arr=at+x/speed
  const sample=(t,m=1,y=0)=>fn({stones:Array(m).fill({x:0,y:0,at}),t,speed,reach,pads:[]}).rise(x,y)
  const peak=sample(arr+1e-9)
  check('pebble',peak>=.025&&peak<=.16&&sample(arr-1e-5)===0&&sample(arr+.901)===0&&sample(arr,1,reach+1)===0&&Array.from({length:17},(_,i)=>sample(arr+(i+1)*.05)).some(a=>a<0)&&close(sample(arr+1e-9,2),2*peak))
 }
 for(const f of layouts){
  const times=oracle(f)
  for(const t of [3.73,0,1.462,7,2.095,11,1,2]){
   const w=fn(JSON.parse(JSON.stringify({...f,t}))),want=times.map(u=>u<=t?u:null)
   check('lit',w.lit.length===want.length&&want.every((x,i)=>close(x,w.lit[i])))
   const all=[...f.stones,...f.pads.map(({x,y},i)=>({x,y,at:times[i]}))]
   const rings=all.filter(s=>s.at<=t&&t<=s.at+f.reach/f.speed)
   const actual=w.rings.slice()
   check('rings',rings.length===actual.length&&rings.every(s=>{const j=actual.findIndex(a=>d(s,a)<1e-8&&close(a.at,s.at)&&close(a.r,(t-s.at)*f.speed));if(j<0)return false;actual.splice(j,1);return true}))
   const shape=worlds[1]({...f,pads:[],t,stones:all})
   for(const p of f.pads)check('originalWaveExact',close(w.rise(p.x,p.y),shape.rise(p.x,p.y)))
   const add=fn({...f,pads:[],t,stones:all.filter(s=>s.at<=t)})
   for(const p of f.pads)check('waveReuse',close(w.rise(p.x,p.y),add.rise(p.x,p.y)))
  }
 }
 return results
}
const stats={}
for(const [i,path] of ['root/world','orig/answer','after/answer','cold/answer'].entries()){
 seed=2909
 stats[path]={bytes:readFileSync(new URL('../'+path+'.mjs',import.meta.url)).length,checks:evaluate(worlds[i]),flowers:worlds[i]({...input,t:7}).lit}
}
console.log(JSON.stringify({layouts:layouts.length,stats},null,2))
