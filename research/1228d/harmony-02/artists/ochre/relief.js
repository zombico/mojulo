function carve(x,y,z,k){
 const a=6.283*k,c=Math.cos(a),s=Math.sin(a),u=x*c+z*s,v=z*c-x*s;
 const h=.8+.124*Math.sin(5*a),t=.28*Math.sin(7*a);
 const r=Math.min(1.29,1/Math.max(.77,1.05*u+.24*v+.28*y,-.89*u+.37*y-.27*v,1.16*Math.abs(v+.19*u)+.21*y));
 const w=r*(.99-.065*y+.073*Math.sin(5*u-4*y+7*a)*Math.sin(6*v+2*y));
 const b=Math.min(y*1.14,h+t*u+.11*v,.99-.44*v+.12*u,.96+.45*u-.15*v)+.038*Math.sin(6*v+3*u+a);
 const f=Math.min(1,1.41/Math.max(.1,Math.hypot(x*w,b,z*w)));
 return [x*w*f,b*f,z*w*f];
}
