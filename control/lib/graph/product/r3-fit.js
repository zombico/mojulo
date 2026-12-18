// R3-specific radial study, millimetres. Heights measured from the counter.
export const r3 = {
  radius:114, rim:143, opening:94, heater:45, heaterRadius:65, sensorRadius:11,
  flangeHeight:100.5, lipThickness:2.5, lidCeiling:151, lidBore:104,
  flangeRadius:101, gripTop:205, allowance:1.5,
  // Vessel cavity from floor to brim, linear interpolation between sections.
  cavity:[[0,3],[69,3],[73,3.6],[78,6],[82,10],[84,15],[85,21],[89,100],[89,103]],
  wall:[[0,0],[69,0],[74,0.6],[80,3.5],[84,8],[86.5,13],[87,20],[91,98],[92,100.5]]
}
export function seating(offset=0,d=r3){
  if(!Number.isFinite(offset)) throw Error('Expected a finite height offset')
  const plate=d.heater+offset
  const gap=plate+d.flangeHeight-d.rim
  const floor=Math.max(plate,d.rim-d.flangeHeight)
  const head=d.lidCeiling-floor-d.flangeHeight-d.lipThickness
  const side=d.opening-Math.max(...d.wall.map(([r])=>r))
  const radial=d.lidBore-d.flangeRadius
  const margin=Math.min(gap,head)-d.allowance
  const status=side<=0||radial<=0?'Radial interference':gap<0?'Pot suspended':head<0?'Lid interference':
    margin<=0?'Tolerance review':'Nominal seat'
  return {plate,floor,side,radial,head,gap,margin,lift:floor-plate,status}
}
export function cavityLitres(profile=r3.cavity){
  return profile.slice(1).reduce((v,[r,y],i)=>{
    const [a,h]=profile[i]
    return v+Math.PI*(y-h)*(r*r+r*a+a*a)/3e6
  },0)
}
