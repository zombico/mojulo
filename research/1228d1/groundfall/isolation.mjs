import {performance08} from './performance.mjs'
import {cases14} from './cases.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const rows=[]
const round=v=>+v.toFixed(2)
for(const [clip,opts] of Object.entries(cases14))for(const t of [0,1.10,1.86,2.65,3.09,4.40]){
 const pair=[]
 for(const version of ['centre','14']){
  const cfg={actor:'Ren',clip,...opts,version,t,hips:0,ribs:0,breath:1,toe:6}
  const m=performance08(cfg).body
  const w=m.walk,g=m.ground,[a,b]=g.legs
  pair.push(g.legs.map(q=>[q.heel,q.ball,q.toe,q.ankle]))
  rows.push({clip,t,version,side:round(w.mid[0]),ahead:round(w.forward),height:round(w.mid[2]-g.base),stanceOffset:round(w.offsetX),clearance:round(a.foot.gap),right:a.foot.state,left:b.foot.state,rightKnee:round(a.bend),leftKnee:round(b.bend)})
 }
 assert.deepEqual(pair[0],pair[1])
}
console.table(rows.filter(q=>q.version==='14'&&(q.clip==='first'||q.t===3.09)))
writeFileSync('isolation.json',JSON.stringify(rows,null,2))
