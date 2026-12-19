// Use the same depth map on the two cut edges and the ribbon between them.
// All distances are in portrait mm. The corner rail follows the cheek fit.
if(wrapAmount>0. && kind<.5 && p.y>44.){
 float u=abs(p.x)/mouth.w;
 float dz=p.z-baseLine;
 float band=(1.-smoothstep(2.,15.,abs(dz)))*(1.-smoothstep(.85,1.27,u))*smoothstep(44.,73.,p.y);
 float strength=band*wrapAmount;
 float cavity=kind<-.5?1.:0.;
 float t=kind<-.5?rgb.y:step(rgb.x,0.);
 float spread=clamp(mouth.y+au(12,p.x)+au(20,p.x),0.,1.);
 float purse=clamp(mouth.z,0.,1.);
 float seal=max(au(23,p.x),au(24,p.x));
 float gape=clamp(mouth.x+.35*au(25,p.x),0.,1.);
 float cushion=1.-smoothstep(.52,1.,u);
 float arch=mouth.w*(.25+.09*spread-.07*purse);
 float target=lipCentre+1.5-arch*u*u;
 float seat=(target-p.y)*.64;
 float corner=smoothstep(.48,1.,u);
 float roll=(.65-.5*seal+.85*purse)*cushion;
 float cupid=.92*bell((u-.26)/.17)-.38*bell(u/.14);
 float fold=1.05*corner*(1.-.65*spread);
 float edge=exp(-abs(dz)*.34);
 float inner=cavity*sin(3.14159265*t);
 float wrap=seat+edge*(roll-fold-gape*t*1.65*cushion)-1.6*inner*smoothstep(.25,4.,C.x);
 // Cheek deformation already affects the skin. Match it inside the cut.
 P.y+=strength*(wrap-cavity*faceShift(p));
 P.z+=strength*edge*(cupid*(1.-.68*gape)+corner*(spread*1.3-.6)
      +gape*(t-.5)*smoothstep(.38,.95,u)*2.9*cushion*min(1.,gape*2.));
 if(kind==0.){
   vec3 curved=normalize(vec3(2.*arch*p.x/(mouth.w*mouth.w),1.,(t-.5)*.8));
   N=normalize(mix(N,R*curved,strength*.4));
 }
}
