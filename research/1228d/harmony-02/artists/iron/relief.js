function carve(x,y,z,k){
 const a=26*k,c=Math.cos(a),s=Math.sin(a),u=c*x+s*z,v=c*z-s*x;
 const h=.81+.12*Math.sin(51*k),t=.21+.16*Math.cos(61*k);
 const cut=Math.max((y+t*u-.13*v)/h,-y/.94,
  Math.abs(u+.16*y)/1.04,Math.abs(v-.29*u+.12*y)/.88,
  .67*u+.92*v+.42*y,-.77*u+.64*v+.63*y);
 const r=(1+.045*Math.sin(6*u+4*y+a)*Math.cos(5*v-2*y)+.032*Math.sin(9*y-3*v+a))
  /Math.max(.816+.067*y,cut);
 return [x*r,y*r,z*r];
}
