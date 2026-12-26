  float band23(float d,float halfWidth,float w){
   return clamp((min(d+.5*w,halfWidth)-max(d-.5*w,-halfWidth))/w,0.,1.);
  }
