export function options(w){
 const {at,context}=w.current, {desk}=w.checkpoint();
 const choices={}
 for(const {from,skill} of context.lessons)if(!context.skills.includes(skill))choices['learn-'+skill]=['Learn '+skill+' from '+from,{op:'learn',from,skill}]
 for(const d of context.exits)choices['walk-'+d.toLowerCase()]=['Walk to '+d,{op:'walk',to:d}]
 if(at==='Desk'&&desk.rev<6){
  let side=v=>v==='W'?'E':'W', direction=v=>v==='W'?'West':'East'
  let {pending,keeper,water,rev}=desk
  function river(key,label,cmd){choices[key]=[label,{op:'river',cmd:{rev,...cmd}}]}
  if(pending)river('accept','Accept as '+direction(pending),{op:'accept',by:pending})
  else river('offer','Offer duty to '+direction(side(keeper)),{op:'offer',to:side(keeper)})
  river('turn','Send water '+direction(side(water)),{op:'turn',to:side(water)})
  river('report','Record Ren’s report',{op:'report',who:'Ren',value:true})
 }
 return choices
}
export function snapshot(w){
 const {tick,at,gas,context}=w.current
 return {tick,gas,at,skills:context.skills,desk:w.checkpoint().desk,choices:Object.keys(options(w))}
}
