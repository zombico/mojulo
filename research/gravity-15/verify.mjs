import {readFileSync as read, writeFileSync as save} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {createClocks} from '../../control/lib/world/clocks.js'
const {earth,art}=vm.runInNewContext(read('plate.js','utf8')+';({earth,art})')
const limits=[[100,1100],[370,680],[100,1100],[318,455],[25,360],[15,145],[0,8],[0,1200],null,[0,12],[0,3],[25,290],[0,1200],[45,290],[1,2.5],[260,940],[160,540],null,null,null,null,null,[0,3],[0,.85],[0,3],[0,3],[0,3],[0,.9],[0,.3]]
const seed={...earth,...art}, keys=Object.keys(seed), entries=[]
assert.equal(keys.length,limits.length)
for(let i=1;i<=9;i++){
 const id='0'+i,group='ABCBCACAB'[i-1],load=k=>JSON.parse(read(id+'/'+k+'.json','utf8'))
 const draft=load('draft'),final=load('final'),changes={...draft,...final}
 const clocks=createClocks({owner:{snapshot:()=>({revision:1})},initial:seed,step:()=>assert.fail(),spacing:0})
 clocks.open()
 for(const stage of [draft,final])for(const [k,v] of Object.entries(stage)){
   assert.ok(Object.hasOwn(seed,k)&&!(group==='A'&&k in earth)&&!(group==='B'&&k in art),id+k)
   const range=limits[keys.indexOf(k)]
   if(range)assert.ok(Number.isFinite(v)&&v>=range[0]&&v<=range[1]&&(!(k in earth)||Number.isInteger(v)),id+k)
   else assert.ok(k==='escort'?['none','dog','person','pair'].includes(v):/^#[0-9a-f]{6}$/i.test(v))
   clocks.think(1)
 }
 const receipt=clocks.close(),cost=receipt.work-1
 assert.ok(cost<=8,id)
 assert.equal(receipt.start,receipt.end)
 assert.deepEqual(clocks.read().state,seed)
 const p={...seed,...changes},dx=p.boatX-p.homeX,dy=p.boatY-p.shoreY-p.drop
 const gap=Math.round(Math.hypot(Math.abs(dx)-p.reach,dy))
 const active=Object.keys(changes).filter(k=>changes[k]!==seed[k])
 const record={id,group,cost,revisionWrites:Object.keys(final).filter(k=>k in draft).length,
  physical:active.filter(k=>k in earth).length,visual:active.filter(k=>k in art).length,
  gap,heading:dx<0?'right':'left',escort:p.escort,draft,final,note:read(id+'/note.md','utf8').trim()}
 entries.push(record)
 console.log(id,group,cost,gap,record.heading,p.escort,active.join(','))
}
save('worlds.json',JSON.stringify(entries,null,2)+'\n')
