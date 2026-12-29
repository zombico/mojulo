 if(ringB>=239.97){
  float r=ringB-248.,a=C.x,d=C.z;
  float diffuse=.47+.7*nd;
  float sheen=pow(1.-max(0.,n.z),3.);
  vec3 clay12=vec3(.72,.76,.75)*diffuse+.065*pow(nh,17.)+.058*sheen;
  vec3 knit=vec3(.089,.126,.158)*(.72+.73*nd+.11*n.y)+vec3(.038,.055,.061)*(.13+.72*nd);
  knit+=vec3(.06,.078,.095)*sheen+.046*pow(nh,18.);
  float seam=exp(-pow(abs((a-.84-.08*sin(r*.18))/.05),2.));
  knit+=.03*seam;
  vec3 final12=clay>.5?clay12:knit;
  if(grid06>3.5&&grid06<4.5)final12=vec3(.18,.26,.32)*diffuse+.09*pow(nh,19.);
  if(r>=52.){
   float lace=smoothstep(.76,.92,d)*smoothstep(59.,61.,r)*(1.-smoothstep(66.,68.,r));
   float tie=(1.-smoothstep(.10,.25,abs(fract(.6*r+.13*abs(a))-.5)))*lace;
   float stripe=1.-smoothstep(.55,1.24,abs(r-65.-d*3.7));
   vec3 shoe=mix(vec3(.079,.13,.17),vec3(.19,.26,.29),smoothstep(.55,.83,d));
   shoe+=vec3(.034)*smoothstep(68.,70.,r);
   shoe+=vec3(.16,.23,.22)*tie;
   shoe=mix(shoe,vec3(.27,.71,.64),stripe*smoothstep(.59,.84,abs(a)));
   shoe=mix(shoe,vec3(.31,.66,.58),1.-smoothstep(.45,.85,abs(r-55.)));
   shoe=mix(shoe,vec3(.78,.80,.73),smoothstep(71.,72.,r));
   shoe*=1.-.34*smoothstep(74.,76.,r);
   final12=shoe*(.55+.69*nd)+.078*pow(nh,17.)+.06*sheen;
  }
  outColor=vec4(final12,1.);return;
 }
 if(grid06>4.5&&ringB>35.){
  float crest=190.-10.5*exp(-pow(abs((C.x-31.)/14.),2.))-5.*smoothstep(34.,59.,C.x);
  vec3 mat=vec3(.72,.76,.75)*(.47+.70*nd)+.065*pow(nh,17.)+.058*pow(1.-max(0.,n.z),3.);
  mat=mix(mat,vec3(1.,.82,.52),step(140.,C.y)*(1.-smoothstep(.35,1.08,abs(crest-ringB))));
  outColor=vec4(mat,1.);return;
 }
