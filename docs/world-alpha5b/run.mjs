import {writeFileSync as write,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {openBellwater} from './capture.mjs'
import {sense,wake} from './select.mjs'
const paired=process.argv.includes('--paired')
const edges=paired||process.argv.includes('--edges')
const sparse=edges||process.argv.includes('--select')
const dir=paired?'paired':edges?'edges':sparse?'selected':'frames'
const {bot,ledger}=await openBellwater()
try{
 const flight=await bot.fly({path:[[-10.35,-4.45],[-7.65,0],[4.55,0]],speed:'walk',dt:.25,render:false})
 console.log(flight.report)
 assert.equal(flight.report.holes.length,0)
 const poses=flight.samples.map(({at,heading,s},i)=>({at,heading,s,beat:Math.floor(i*5/flight.samples.length)}))
 const views=[],last={}
 for(const pose of poses){
   const {visible,eye,fringe}=await bot.teleport({...pose,render:false,probe:true})
   const reasons={}
   for(const mode in ledger){
     const now=sense({...pose,visible,fringe},ledger[mode][pose.beat])
     reasons[mode]=wake(now,last[mode],edges)
     last[mode]=now
   }
   views.push({...pose,eye,visible,fringe,reasons})
 }
 console.log(views.map(x=>x.visible.join('')).join(' '))
 mkdirSync(dir,{recursive:true})
 for(const [i,p] of views.entries()){
   for(const mode in ledger){
    if(sparse&&!p.reasons[mode]&&!(paired&&Object.values(p.reasons).some(Boolean)))continue
    const {jpg,triangles,calls}=await bot.teleport({...p,mode})
    write(dir+'/'+mode+i+'.jpg',Buffer.from(jpg.split(',')[1],'base64'))
    p[mode]={triangles,calls}
   }
   if(i%10===0)console.log(i,p.show)
 }
 write(paired?'paired.json':edges?'edges.json':sparse?'selected.json':'run.json',JSON.stringify({report:flight.report,views,ledger}))
}finally{await bot.close()}
