export function history03(events,sources,previous=null){
 // Recent practice has more influence. The slow record needs sustained repetition.
 const slow={},fast={},keys=Object.keys(sources[0])
 for(const k of keys){
  slow[k]=previous?previous.slow[k]:0
  fast[k]=previous?previous.fast[k]:0
  if(!Number.isFinite(slow[k])||!Number.isFinite(fast[k]))throw Error('Incomplete record')
 }
 for(const id of events){
  const target=sources[id]
  for(const k of keys){
   if(!Number.isFinite(target?.[k]))throw Error('Invalid observation')
   slow[k]+=.098*(target[k]-slow[k])
   fast[k]+=.43*(target[k]-fast[k])
  }
 }
 return {slow,fast}
}
export function settle03(record,t,strength=1){
 const {sin,cos,exp,PI,tanh}=Math
 const phase=(start,dur)=>{const x=Math.min(1,Math.max(0,(t-start)/dur));return x*x*(3-2*x)}
 const get=k=>strength*(record.slow[k]*.86+record.fast[k]*.14*exp(-t/5))
 const drop=get('yieldMm'),lean=get('forward'),watch=get('watch'),search=get('range'),elbow=get('bend')
 const h=phase(.45,1.57),r=phase(.72,2.29),legs=phase(.48,1.79),eyes=phase(.21,.46)
 const u=2*PI*(t/4.78+phase(.35,2.1)*(elbow/95+drop/158+get('air')*.32))
 const inhale=.48-.43*cos(u)
 const drift=phase(4.13,.43)-phase(6.25,.53),check=phase(4.42,.93)-phase(6.53,1.23)
 const favor=26*tanh((elbow-drop+1.35*watch)/21)
 const gaze=watch*(1.16+.21*sin(u))+.17*get('twist')
 const head=h*(gaze+1.9*sin(u)*search/16)-check*.58*watch
 const chin=h*(1.1*get('pitch')+.32*watch+get('down')*.46-.25*lean+.65*sin(u))+.78*check*get('down')
 const weight=legs*(.95+.09*cos(u)+.16*check)
 const tilt=-favor*.11*weight
 const rib=(.34*watch+.23*get('twist'))*r
 const lift=2.45*get('shoulders')-.13*lean
 const blink=time=>phase(time,.097)-phase(time+.117,.134)
 const mouth=r*(.61+.13*sin(u-.3)+.17*check)
 return {
  inhale, head, chin, roll:h*(get('roll')*2.7+watch*.11+favor*.055)+.63*r*sin(u),
  gazeX:-(.63*watch*(eyes-h)+.29*watch*h-.62*watch*(drift-check)+1.25*eyes*sin(u+.8)),
  gazeY:eyes*(-get('down')*.9-.42*get('pitch')-.35*watch+.42*cos(u)),
  dx:favor*weight,dy:-drop*.39*weight,dip:drop*1.12*weight+.85*legs*(1-inhale),
  tilt,lean:-.51*tilt+1.1*r*sin(u-.2),chest:rib+1.4*r*sin(u),pelvis:-.38*rib,
  flex:r*(lean*1.06+.19*watch+1.1-1.28*inhale),tip:r*(drop*.12+lean*.27),
  habit:{bend:r*(elbow*1.02+get('swing')*4),swing:r*.11*sin(u)*get('swing'),
    sweep:r*(elbow*.39+drop*.065),lift:r*(lift+.42*inhale),forward:r*(get('shoulders')*.87+.018*lean),
    asym:r*favor/15},
  face:{AU1:h*.012*Math.abs(watch),AU2R:h*.011*Math.abs(watch),
   AU4:r*get('brow')*1.48,AU7:.06+r*(.85*get('narrow')+.005*drop),
   AU12R:mouth*get('smile'),AU12L:mouth*get('smileL'),AU6:.30*mouth*get('smile'),
   AU24:r*get('jaw')*1.2,AU25:inhale*(.035+.055*r*get('smile')),
   AU45:blink(1.05+.033*drop+.018*elbow)+blink(5.85+.035*watch+.022*elbow)}
 }
}
