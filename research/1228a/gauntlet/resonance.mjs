// Design-side search. The caller supplies the intended contrast and budgets.
// A seed is a small set of generative choices. It contains no pass/fail labels.
export function compare(want,runs,available=true){
 if(!Array.isArray(want)||want.length!==2||want.some(x=>typeof x!=='string'||!x))
  throw Error('Specify two outcomes')
 if(!available||runs?.length!==2||[0,1].some(i=>!runs[i]?.outcome))return 'unavailable'
 return want.every((outcome,i)=>runs[i].outcome===outcome)?'supported':'contradicted'
}
export function compose(brief,candidates,measure,limit=candidates.length){
 if(!Number.isSafeInteger(limit)||limit<0)throw Error('Invalid measurement allowance')
 const decisions=[],possible=[]
 for(const proposal of candidates.slice(0,limit)){
  const observations=measure(structuredClone(proposal))
  const finding=compare(brief.want,observations.runs,observations.available)
  const viable=finding==='supported'&&observations.invariant===true
  decisions.push({proposal:structuredClone(proposal),observations,finding,viable})
  if(viable)possible.push(proposal)
 }
 const incomplete=decisions.length<candidates.length
 const status=incomplete?'unfinished':possible.length===0?'unmet':possible.length===1?'selected':'ambiguous'
 const seed=status==='selected'?structuredClone(possible[0]):null
 return {brief:structuredClone(brief),status,seed,decisions,measured:decisions.length,
  remaining:candidates.length-decisions.length}
}
