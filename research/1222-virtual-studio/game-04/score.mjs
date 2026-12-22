import {world,simulate} from './engine.mjs'
export const cases=[
 ['Low awning',[65,3.55,5.5,80,-.4]],
 ['Early sweep',[66]],
 ['Second watch',[0,1.8,4.95]],
 ['Running start',[0,2.55,4.5]],
 ['Fast pulse',[65,3.55,5.5,80,-1.95,47]],
 ['Short beam',[0,1.8,3.75]],
 ['Broken seal',[64,3.55,5.5,80,-1.95,40,50]],
 ['Brief eclipse',[22,2,3,76,-1.95,11]],
 ['Narrow escape',[62]],
 ['No respite',[38,1.6,6.25,90,-1.95,78]],
 ['High water',[65,3.55,5.5,80,-1.95,40,0]],
 ['Turning tide',[68]],
 ['Returning shift',[0,2.45,4.4]],
 ['East post',[23,3.45,4.25,73,-1.95,54]],
 ['Long shadow',[65,3.55,5.5,80,-1.2,40,44]],
 ['Sundown',[61,3.55,5.5,81]]
]
export function judge(w){
 let walk=simulate(w,1,0).end==='Ferry',bare=[],grid=[],tight=[]
 for(let d=0;d<80;d++){
 let free=simulate(w,0,d).end==='Ferry'
 if(free)bare.push(d)
 let row=[]
 for(let r=d;r<300;r++){
 let a=simulate(w,0,d,r,true)
 if(a.end!=='Ferry')continue
 let protectedHit=a.frames.some(h=>h.inv&&h.beam&&!h.cover)
 row.push([r,protectedHit&&!free?1:0])
 }
 grid.push(row)
 if(!free&&row.length<=12&&row.some(v=>v[1]))tight.push(d)
 }
 let ok=walk&&bare.length>=1&&bare.length<=9&&bare[0]>=60&&tight.length>=1
 return {walk,bare,grid,tight,ok}
}
