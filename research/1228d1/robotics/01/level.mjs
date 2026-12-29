// Post-trial diagnostic. Preserve the frozen controller. Perturb only the
// capability model. Do not treat the original drawing as evidence of fit.
import {read} from './score.mjs'
import {evaluate} from './bench.mjs'
export function lowerOnly(id){
  const src=read('before/'+id+'/design.js')
  const change='\nconst commissioned=build;build=job=>{const d=commissioned(job);d.kit.high=false;return d}'
  const {design,...run}=evaluate(src+change,'grove',true)
  return {...run,kit:design.kit}
}
