if(finishHair>.5 && C.z>.5){
 float az=atan(P.x,P.y);
 bool locks=C.z>1.5;
 bool parted=style==1||style==2;
 float across=locks?az*1.27324+.024*sin(.07*P.z+az*2.):
   parted?(P.z+.005*P.x*P.x+.11*P.y)/143.:
   (P.x-.32*P.z+.18*P.y)/158.;
 float along=locks?P.z/98.:parted?abs(P.x)/103.:P.z/94.;
 vec2 q=vec2(across,along);
 if(style==0||style==4)q+=.012*sin(P.xy*.51+P.z*.31);
 vec2 fibre=texture(fibreMap,q).rg;
 float dark=texture(fibreMap,q*vec2(.41,.83)+.3).r;
 if(locks && C.y>.71+.29*fibre.g)discard;
 float tone=.48+.94*fibre.r+.44*dark;
 g*=style==0||style==4?mix(1.,tone,.32):tone;
 if(locks)g*=1.+.23*smoothstep(.65,1.,C.y);
}
