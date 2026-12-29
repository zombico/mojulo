// Proposed E policy for this instrument. No participant received this file.
// The host owns the grant ledger and the revision of the current reading.
export function decide({grant,subject,incident,revision,used,reading,wallet,reserve=2,threshold=.25}){
  const hold=why=>({action:'hold',why})
  if(!grant||grant.subject!==subject)return hold('scope')
  if(grant.revoked)return hold('revoked')
  if(grant.mode==='once'&&grant.incident!==incident)return hold('new invitation required')
  if(!['once','standing'].includes(grant.mode))return hold('no grant')
  if(used)return hold('already exercised')
  if(!reading||reading.revision!==revision||reading.subject!==subject)return hold('measure this revision')
  const {sides,radius}=reading
  if(!Number.isInteger(sides)||sides!==18||!(Number.isFinite(radius)&&radius>0)||!(threshold>0&&Number.isFinite(threshold)))return hold('check measurement')
  const gap=radius*(1-Math.cos(Math.PI/sides))
  if(gap<=threshold)return hold('within tolerance')
  const target=Math.ceil(Math.PI/Math.acos(1-threshold/radius)),cost=target-sides+1
  if(!Number.isSafeInteger(cost)||!Number.isSafeInteger(wallet)||!Number.isSafeInteger(reserve)||reserve<0||cost> wallet-reserve)return hold('protect reserve')
  return {action:'preview',sides:target,cost,why:'measured gap within mandate'}
}
