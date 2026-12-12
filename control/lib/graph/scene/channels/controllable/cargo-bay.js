// A roll-on conversion for the 111 m submarine. The deck and door are two
// vertex-colour batches in keel coordinates, carried through the dive.
export function buildCargoBay(THREE, hull, box, batch) {
  const steel = 0x536777, dark = 0x202e3b, edge = 0x98a7a9, yellow = 0xf1a52a;
  const deck = 10.55, hinge = 46, length = 8.25;
  const sides = [-1, 1];
  // Widen the pressure hull while keeping the loading aperture in metres.
  hull.scale.x *= 1.62;
  const frame = new THREE.Group();
  frame.scale.x = 1/1.62;
  frame.position.y = 5; // Hinge at 51 m, lip at 59.195 m from the origin.
  hull.add(frame);
  box(0,26,deck-.34,15.8,40,.68,steel);
  box(0,32,deck+.015,9.3,28,.03,dark);
  // Keep the original sail in a separate compartment behind the bulkhead.
  box(0,26.6,deck+4,14,.55,8,steel);
  box(0,26.92,deck+4,8,.15,6.4,dark);
  for (let i=0; i<7; i++) box(0,27.02,deck+1.4+i*.84,7.7,.12,.75,steel);
  box(0,27.1,deck+6.9,5,.12,.15,0xffda82,2);
  box(0,27.1,deck+3.9,7.8,.12,.3,yellow);
  box(0,33,deck+8.32,14.6,26.8,.65,steel);
  for (let i=0;i<6;i++) {
    box(0,22.4+i*4.1,deck+8.72,12,3.85,.22,dark);
    box(0,22.4+i*4.1,deck+8.86,10,3.58,.12,steel);
  }
  for (const s of sides) {
    // Stepped shoulder, rubbing strakes and recessed panel vents.
    box(s*7.53,33,deck+8.29,.82,26,.36,edge,1,-s*.85);
    box(s*7.94,33,deck+1,.38,26,.46,dark);
    box(s*7.97,33,deck+6.38,.26,26,.19,edge);
    for (let i=0; i<9; i++) {
      const y = 21.6+i*2.85;
      box(s*8,y-1.35,deck+3.5,.31,.16,6.2,dark);
      for(let j=0;j<4;j++) box(s*7.91,y,deck+2.1+j*.31,.12,1.83,.16,dark);
      box(s*7.94,y,deck+4.69,.15,.55,.15,edge);
    }
    box(s*6.45,33,deck+4,2.5,26,8,dark);
    box(s*7.5,21,deck-1.8,1.6,49,3,steel);
    box(s*7.86,21,deck-.35,.95,49,.55,edge);
    box(s*6.4,46,deck+4,2.4,.36,8.12,steel);
    box(s*5.14,46.2,deck+4,.18,.2,7.9,yellow);
    for (let i=0;i<9;i++) {
      const y=21.6+i*2.85;
      box(s*7.72,y,deck+4,.28,2.54,7.6,steel);
      box(s*7.91,y,deck+5.6,.14,2.55,.72,yellow);
      box(s*5.17,y,deck+4,.28,.24,7.96,steel);
      box(s*4.98,y,deck+6.3,.14,1.7,.18,0xffde94,2);
      box(s*4.22,y,deck+.05,.17,2.2,.04,yellow);
      box(s*2.35,y,deck+.05,1.47,2.75,.05,0x495462);
      box(s*7.65,y,deck+8.1,.32,.58,.22,0x73dbed,2);
    }
    for(let i=0;i<6;i++) box(s*6.31,46.21,deck+.8+i*1.24,1.3,.13,.48,i%2 ? dark : yellow);
    box(s*6.43,46.23,deck+7.6,1.6,.15,.24,0xff5424,2);
    box(s*4.85,46.25,deck+8.3,1.24,.15,.24,0xffe9ba,2);
  }
  const bay = batch('Freight hold',false);
  frame.add(bay);
  box(0,length/2,-.18,9.94,length,.36,dark);
  for(let i=0;i<24;i++) {
    const y=(i+.5)*length/24;
    box(0,y,.015,9.73,.27,.03,steel);
    for(const s of sides) {
      box(s*4.63,y,.06,.5,.35,.08,i%4<2 ? yellow : dark);
      box(s*2.28,y,.048,1.45,.16,.055,edge);
    }
  }
  for(const x of [-4.4,-2,0,2,4.4]) box(x,length/2,-.45,.29,length,.2,steel);
  for(const y of [.3,4,7.94]) box(0,y,-.55,9.85,.33,.18,yellow);
  const door = batch('Loading ramp',false);
  frame.add(door);
  door.position.set(0,hinge,deck);
  let phase = 0;
  return (rule, dt = 0) => {
    phase = rule?.type === 'shot' ? Math.max(0,Math.min(1,phase+(rule.rampOpen ? 1 : -1)*dt/1.65)) : 0;
    const t = phase*phase*(3-2*phase);
    door.rotation.x = Math.PI/2*(1-t) + Math.asin(.95/length)*t;
  };
}
