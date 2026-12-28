import {readFileSync} from 'node:fs'
import {cohort,rows,summary,csv} from './measure.mjs'
export const controls=JSON.parse(readFileSync(new URL('direct.json',import.meta.url)))
export const direct=cohort(controls,true)
export function pairs(){
  return rows.map((r,i)=>{
    const control=direct[i]
    return {node:r.node,id:r.id,mapChoice:r.choice,directChoice:control.choice,
      map6:r.free,direct6:control.free,delta6:r.free-control.free,
      map5:r.hint,direct5:control.hint,
      mapFinal:r.chosen,directFinal:control.chosen,delta:r.chosen-control.chosen}
  })
}
if(import.meta.main)process.stdout.write(csv(process.argv.includes('--summary')?summary(direct):pairs()))
