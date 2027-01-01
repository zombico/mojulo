// Pure reads of a pinned snapshot. No access to the editor during a turn.
export function projection(d,at){
  const source=d.recipes?.[at]?.manifest?.inheritance
  if(source?.schema==='orientation-05')return source
}
export function residentShape(d){
  const p=projection(d,'Fork')
  if(p?.kind!=='body'||p.name!==d.resident)return
  if(!Number.isFinite(p.radius)||!Number.isFinite(p.height)||p.radius<=0||p.height<=0||p.radius>2||p.height>4)throw Error('Invalid inherited size')
  return {radius:p.radius,height:p.height}
}
export function collection(s){
  const p=projection(s.definition,'Trail')
  if(p?.kind!=='collection')return
  if(!Array.isArray(p.pickups)||p.pickups.length>20||!Number.isInteger(p.required)||p.required<1||p.required>p.pickups.length)throw Error('Invalid inherited collection')
  const saved=p.carried??[],cut=p.afterTick??0
  if(!Number.isSafeInteger(cut)||cut<0||cut>s.tick||!Array.isArray(saved)||saved.length>p.pickups.length||
    !saved.every(i=>Number.isSafeInteger(i)&&i>0&&i<=p.pickups.length)||new Set(saved).size!==saved.length)
    throw Error('Invalid inherited progress')
  const picked=new Set(saved)
  for(const step of s.motion?.history??[]){
    if(step.tick<=cut)continue
    if(step.from!=='Trail'||step.to!=='Trail')continue
    for(const part of step.parts){
      if(part.at!=='Trail'||part.digest!==s.definition.recipes.Trail.digest)continue
      p.pickups.forEach(({at,radius},i)=>{
        if(Math.hypot(at[0]-part.end[0],at[1]-part.end[1])<=radius)picked.add(i+1)
      })
    }
  }
  return {item:p.pickups[0].item,picked:[...picked],count:picked.size,required:p.required,
    unlocked:picked.size>=p.required,won:s.at==='Finish'&&picked.size>=p.required,
    remaining:p.pickups.flatMap(({at},i)=>picked.has(i+1)?[]:[{id:i+1,x:at[0],y:at[1]}])}
}

// An inherited flat collection has exactly one floor and numbered slots.
// The projection may outlive a recipe revision. Keep the source facts for
// every slot, including earned ones, so consumers can reject skipped edits.
export function trailOwner(pin){
  const p=pin?.manifest?.inheritance
  if(p?.schema!=='orientation-05'||p.kind!=='collection'||p.ref!==pin.ref||
    !p.sourceDigest||!pin.digest||!pin.ref||!p.pickups?.length)return
  return {ref:pin.ref,revision:pin.digest,source:p.sourceDigest,
    slots:p.pickups.map(({item,at,radius})=>[item,...at,radius])}
}
