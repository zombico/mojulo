// Illustrative surface of revolution in model units. Both ends meet the axis.
export function profile(t){
 const r=Math.sin(t),u=r*r;
 return [r,Math.cos(t)*(.13+.94*u-.53*u*u)];
}
export function measure(steps=2048){
 let area=0,volume=0;
 let [r,y]=profile(0);
 for(let i=1;i<=steps;i++){
  const [s,z]=profile(Math.PI*i/steps);
  area+=Math.PI*(r+s)*Math.hypot(r-s,y-z);
  volume+=Math.PI*(r*r+r*s+s*s)*(y-z)/3;
  r=s;y=z;
 }
 const radius=Math.cbrt(3*volume/(4*Math.PI));
 return {area,volume,radius,sphere:4*Math.PI*radius**2};
}
