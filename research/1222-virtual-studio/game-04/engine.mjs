import fs from 'node:fs'
import {cards} from './lab.mjs'
import {begin,state,inside,active} from './rules.mjs'
import {step} from './kernel.js'
export const base=JSON.parse(fs.readFileSync('C.json'))
const source=fs.readFileSync('kernel.js','utf8').replace('const S = copy(S0);','const S = S0;').replace("'./cards.js'","'"+new URL('./cards.js',import.meta.url).href+"'")
export const fast=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).step
export function world(phase=65,a=3.55,b=5.5,first=80,shelter=-1.95,on=40,walk=48){
 let w=structuredClone(base);w.sentries[0].phase=first;Object.assign(w.sentries[1],{phase,y:[a,b],on});w.shelters[0].y[0]=shelter;w.sentries[2].phase=walk;return w
}
export const dev=[world(),world(0),world(65,3.55,5.5,80,-1.95,88)]
// Track relative to the start of movement. On this grounded rail, idle at spawn is inert.
let tracks=new Map()
function track(l,r){
 let key=l+':'+r
 if(tracks.has(key))return tracks.get(key)
 let s=begin(cards[2],base,l),a=[]
 for(let f=0;f<300;f++){
 s=fast(s,[0,127,f===r?4:0])
 const row=state(s,base)
 a.push([row[1],row[4]])
 if(row[1]>=7)break
 }
 tracks.set(key,a);return a
}
export function simulate(w,l,d,r=null,full=false){
 let a=track(l,r==null?-1:r-d),x=w.routes[l].x,frames=[],end='Bell'
 for(let j=0;j<a.length&&j+d<300;j++){
 let [y,inv]=a[j],f=j+d,p=[x,y],cover=w.shelters.some(k=>inside(k,p)),beam=w.sentries.some(k=>inside(k,p)&&active(k,f)),hit=beam&&!cover&&!inv
 if(full)frames.push({f,y:+y.toFixed(4),inv,beam,cover})
 if(hit||y>=7||f===299){end=hit?'Beam':y>=7?'Ferry':'Bell';return full?{end,f,frames}:{end,f}}
 }
 throw Error('missing end')
}
export function run(w,fn,cap=480){
 let log=[]
 const probe=(l,d,r=null)=>{
 if(![0,1].includes(l)||!Number.isInteger(d)||d<0||d>79||r!==null&&(!Number.isInteger(r)||r<d||r>299))throw Error('invalid input '+[l,d,r])
 if(log.length>=cap)throw Error('budget')
 let v=simulate(w,l,d,r,true);log.push([l,d,r,v.end,v.f]);return v
 }
 let answer=fn(probe)
 return {answer,log}
}
