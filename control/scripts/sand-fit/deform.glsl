if(setback>0. && (kind==0. || kind==7.)){
 // The lower patch is generated at the lid, then meets the face at its edge.
 vec3 anchor=kind==7.?vec3(p.xy,P.z):p;
 float shiftY=faceShift(anchor);
 if(shiftY>0.){
   const vec3 h=vec3(.25,0.,0.);
   vec3 grad=2.*vec3(faceShift(anchor+h)-faceShift(anchor-h),
     faceShift(anchor+h.yxz)-faceShift(anchor-h.yxz),faceShift(anchor+h.yzx)-faceShift(anchor-h.yzx));
   vec3 local=transpose(R)*N;
   N=normalize(R*(local+grad*local.y/max(.1,1.-grad.y)));
   P.y-=shiftY;
 }
}
// Lower lid rows carry the measured cheek depth at their bottom stitch in rgb.z.
// Use the moving lash line as the other endpoint, preserving both boundary curves.
if(kind==7. && fairing>0.){
 float x=abs(p.x)-socket.x;
 float t=rgb.x;
 float height=socket.y-P.z;

 float edge=socket.z-.024*x*x-.20*x+.35;
 float endY=rgb.z-smoothRetreat(vec3(p.x,rgb.z,socket.y-13.));
 float startY=edge-.029*pow(abs((height-13.*t)/max(.01,1.-t)),2.);
 float bridge=mix(startY,endY,t*t*(3.-2.*t))+.26*sin(3.14159*t);
 float influence=(1.-smoothstep(9.,18.,abs(x)))*smoothstep(0.,.2,t)*(1.-smoothstep(.84,1.,t));
 P.y=mix(P.y,bridge,influence*fairing*.75);
}
