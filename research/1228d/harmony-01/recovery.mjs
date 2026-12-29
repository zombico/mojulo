// Follow-up to the blind review. Keep the count and the sockets. Recess bright
// rim work so the hard dark surround is visible from low chase cameras.
export function recovery(edit){
 edit('shoe(11.35,1.26,6.85,.65,.66,0xb3a88e,2)','shoe(11.35,1.03,6.85,.47,.66,0x283039,2)')
 edit('shoe(9.96,1.28,4.56,.23,1.53,0x8b461c)','shoe(9.96,1.41,4.42,.19,1.22,0xf8ba13,3)')
 edit('shoe(7.9,1.08,5.85,.64,1.38,0x707b83,2)','shoe(7.9,1.08,5.85,.64,1.38,0x424854,2)')
 edit('shoe(2.91,1.07,1.98,.26,.51,0xe78239)','shoe(2.91,1.07,1.98,.26,.51,0x894332)')
}
export const balance=`  if(s.spare.x==2. && role==3.){
    let radius=length(v.rest.xz);
    let distanceToPad=distance(s.eye.xyz,p);
    let travel=smoothstep(23.,54.,distanceToPad);
    let bed=smoothstep(6.7,9.,radius);
    let recess=mix(.82,.47,bed);
    c*=mix(recess,.33,travel);
  }
  if(s.spare.x==2. && role==2.){c*=.80;}
`
