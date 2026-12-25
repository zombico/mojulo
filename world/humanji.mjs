// RECONSTITUTION 12 / H18 clay.pose, Iva episode 9. Project the symmetric
// shoulder and wrist constraints without compiling the display mesh.
export function extension(scale,t=.5){
  const phase=2*Math.PI*t,reserve=.16
  const u=(1-Math.cos(phase))*.5
  const x=Math.min(1,Math.max(0,(u-.09*reserve)/(.94-.09*reserve)))
  const reach=x*x*(3-2*x)
  const pitch=Math.sin(phase)*.013+.044*reach
  const shoulderY=1.04+.33687096774193526*Math.cos(pitch)
  const shoulderZ=.33687096774193526*Math.sin(pitch)
  const span=.3224203230633046*scale+.2754289059013873*scale-.010-reserve*.048
  const squared=span**2-(.18682258064516127-.157)**2-(shoulderY-(1.078+.192*reach))**2
  return Math.min(.335+.415*reach,shoulderZ+.078+Math.sqrt(Math.max(0,squared)))
}

// Wharf striker. Find the first contact on a one-second forward stroke,
// then use Rupa's normal energy loss with steel restitution 0.5 and no slip.
export function strike({scale,hands},distance){
  if(!hands||extension(scale)<distance)return null
  let lo=0,hi=.5
  for(let i=0;i<16;i++){
    const mid=(lo+hi)/2
    if(extension(scale,mid)<distance)lo=mid
    else hi=mid
  }
  const closing=(extension(scale,hi)-extension(scale,hi-.005))/.005
  const normal=Math.max(0,closing)
  const energy=.5*(.45*hands)*(normal*normal*(1-.5**2))
  return energy<.025?null:{material:'steel',closing,energy}
}
