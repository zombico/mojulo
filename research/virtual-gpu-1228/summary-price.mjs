import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {choosePrice} from '../../world/render/price.mjs'
const dir=process.argv[2]
const cases=readdirSync(dir).filter(f=>/^grid\d-\d+.json$/.test(f)).map(f=>JSON.parse(readFileSync(join(dir,f)))).sort((a,b)=>a.kind-b.kind||a.taps-b.taps)
const names=['','Grain','Slats','Reflection','Relief']
const lines=['Effect,Taps,Selected views,Direct ms,One ms,Four ms,Eight ms,Selected ms,Worst test RMSE,Extra calibration ms,Estimated frames to repay']
for(const {kind,taps,rows,choice,test} of cases){
  if(choosePrice(rows.slice(0,4))!==choice)throw Error('Decision mismatch')
  const extra=rows.slice(0,4).reduce((s,r)=>s+r[1].ms+r[4].ms+r[8].ms,0)
  const result=test.find(x=>x.selected)
  const saving=test[0].ms-result.ms
  const repay=choice===0||saving<=0||result.worst>14.5?'':Math.ceil(extra/saving)
  lines.push([names[kind],taps,choice,...test.map(x=>x.ms.toFixed(2)),result.ms.toFixed(2),result.worst.toFixed(3),extra.toFixed(2),repay].join(','))
}
writeFileSync(join(dir,'Shrine-10.csv'),lines.join('\n')+'\n')
