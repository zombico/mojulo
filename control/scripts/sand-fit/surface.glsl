uniform vec4 sourceEye;  // atlas x, y, half pupil span and nostril line
uniform vec4 sourceLip;  // centre x, y, half mouth span, chin
uniform vec4 rails;      // nasal base z, chin z, nose width and nostril span
uniform vec3 skinTone,hairTone;
uniform float painted;
vec3 sampleRef(vec2 p){return texture(img,p/vec2(1536.,1024.)).rgb;}
vec3 pic(vec2 pixel){
 vec2 q=(pixel-vec2(329.,365.))/2.9;
 vec2 pos=sourceEye.xy+q*(sourceEye.z/socket.x);
 return mix(skinTone,sampleRef(pos),painted);
}
vec3 fitted(vec3 p){
 float z=p.z,x=p.x;
 float b=clamp((socket.y-z)/(socket.y-rails.x),0.,1.);
 float a=clamp((rails.x-z)/(rails.x-baseLine),0.,1.);
 float t=clamp((baseLine-z)/(baseLine-rails.y),0.,1.);
 float y=mix(sourceEye.y,sourceEye.w,b)+max(0.,z-socket.y)*(-sourceEye.z/socket.x);
 y=mix(y,sourceLip.y,a);
 y=mix(y,sourceLip.w,t);
 float scale=sourceEye.z/socket.x;
 float nose=rails.w/rails.z;
 float lip=sourceLip.z/mouth.w;
 float k=mix(scale,nose,smoothstep(.14,1.,b));
 k=mix(k,lip,smoothstep(0.,1.,a));
 k=mix(k,scale,smoothstep(.28,1.,t));
 float w=mix(sourceEye.x,sourceLip.x,b);
 float u=w+x*mix(k,scale,smoothstep(25.,57.,abs(x)));
 float limit=mix(64.,47.,t);
 u=clamp(u,w-limit*scale,w+limit*scale);
 vec3 colour=sampleRef(vec2(u,y));
 float weight=(1.-smoothstep(48.,limit+3.,abs(x)))*(1.-smoothstep(.78,1.,t))*(1.-smoothstep(60.,82.,z));
 return mix(skinTone,colour,weight);
}
