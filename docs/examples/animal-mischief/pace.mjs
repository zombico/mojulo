// One full left/right cycle in world units. A little overlap keeps the
// next pair on the ground before the loaded side lifts.
export const cycle=1.04,stance=.55;
export function pawStep(distance,side,front){
 const p=(distance/cycle+(side<0 ? .5 : 0)+(front ? .94 : 0))%1;
 const t=Math.max(0,(p-stance)/(1-stance));
 // Subtract root travel even in flight. The smoothstep returns each pad
 // to its next print with zero world velocity at both ends of the swing.
 const arc=Math.sin(Math.PI*t)**2;
 return {
  forward:cycle*(stance/2-p+t*t*(3-2*t)),
  lift:arc*(front ? .115 : .085),
  curl:-Math.sin(2*Math.PI*t)*arc*(front ? .46 : .31),
  out:arc*(front ? .017 : .024)
 };
}
