// Source portrait rows near the jaw contain the photographed neck shadow.
// Stop it wrapping around the side. Keep the chin centre and lower lip.
if(K==0. && chinBlend>0.){
 float side=smoothstep(6.,24.,abs(rest.x));
 float lower=smoothstep(9.,23.,baseLine-rest.z);
 float rim=smoothstep(.44,.79,(baseLine-rest.z)/(baseLine-rails.y));
 float fade=max(side*lower,rim*.85);
 // Lift the broad shadow, carrying the local stubble and skin contrast through.
 if(fade>0. && painted>0.){
   vec3 d=vec3(1.4,0.,0.);
   vec3 mean=.25*(fitted(rest+d)+fitted(rest-d)+fitted(rest+d.zyx)+fitted(rest-d.zyx));
   vec3 lift=max(skinTone*.98-mix(mean,pigment,.25),vec3(0.));
   pigment+=lift*fade*chinBlend*painted;
 }
}
