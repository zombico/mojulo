function carve(x,y,z,k){
 // Intersect each ray with a tilted crown and three cleavages.
 const a=13*k,c=Math.cos(a),s=Math.sin(a),u=c*x+s*z,v=c*z-s*x,
 h=.795+.124*Math.sin(27*k),
 d=Math.max(.82,Math.abs(u+.18*y),1.15*Math.abs(v-.09*u),
 .86*u-.75*v+.27*y,(y+(.11+.24*Math.cos(34*k))*u-.14*v)/h,-y),
 r=Math.min(1.38/Math.max(1,Math.hypot(x,y,z)),(1+.045*Math.sin(8*u+5*v+43*k)+.052*Math.sin(7*y-3*u+19*k))/d);
 return [r*x,r*y,r*z]
}
