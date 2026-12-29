// The planner receives anonymous offers. No catalogue, source arrays, withheld
// outcomes or physical units enter the decision.
import {surfaceBudget} from '../../../../world/render/surface-budget.mjs'
export function decide(pilots,pages,objective='tolerance',exact=true){
  if(!['appearance','tolerance'].includes(objective))throw Error('Unknown objective')
  const n=pilots.length,m=pilots[0][0].length
  const losses=pilots.map(row=>row.map(observations=>{
    if(observations.length!==m||!m)throw Error('Inconsistent calibration')
    let total=0
    for(const {normalised,mse} of observations){
      if(objective==='appearance') total+=mse
      else {
        const missed=normalised===null||normalised>1
        // One miss costs more than every tie breaker combined.
        total+=missed?1+1/(2*n*m):normalised/(2*n*m)
      }
    }
    return total
  }))
  const {spent,modes}=surfaceBudget(losses,pages,{exact})
  return {spent,modes}
}
