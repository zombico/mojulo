uniform sampler2D gDepth;
uniform mat4 gVP;
uniform vec3 gLamp;
uniform vec4 gShape,gTime,gHot,gEmber;
uniform float gMode;
float visTap(vec3 v,vec2 o){
 return step(v.z,texture2D(gDepth,v.xy+o/384.).r+.000065);
}
float gVis(vec3 p,vec3 n){
 vec4 a=gVP*vec4(p+n*.047,1.);
 vec3 v=a.xyz/max(a.w,.0001)*.5+.5;
 float f=visTap(v,vec2(.23,.59))+visTap(v,vec2(-.61,.29))+visTap(v,vec2(-.28,-.58))+visTap(v,vec2(.57,-.32));
 return mix(1.,.25*f,step(0.,a.w)*step(max(abs(v.x-.5),abs(v.y-.5)),.495));
}
vec3 inherit(vec3 old,vec3 p,vec3 n,vec3 e,vec3 albedo,float alloy,float aoV,float lamp){
 vec3 dir=gLamp-p;
 float rr=dot(dir,dir);
 vec3 ray=dir*inversesqrt(max(rr,.0001));
 float d=max(dot(n,ray),0.);
 float h=pow(clamp(dot(n,normalize(ray+e)),0.,1.),gTime.x);
 vec3 bounce=vec3(gShape.y);
 vec3 direct=gShape.z*d*(.30+.85*albedo)+gShape.w*h*(.45+.55*alloy);
 vec3 lit=bounce+direct*gVis(p,n);
 float t=max(gTime.y,0.);
 float env=step(0.,gTime.y)*(1.-smoothstep(.28,.46,t))*mix(exp(-t/gTime.z),exp(-t/gTime.w),gHot.w);
 vec3 col=mix(gHot.rgb,gEmber.rgb,smoothstep(0.,.32,t));
 vec3 fresh=lit*col*(env*mix(1.,aoV,gEmber.w)*(1.-.88*lamp)/(1.+rr/(gShape.x*gShape.x)));
 return mix(old,fresh,step(.5,gMode))*(1.-step(1.5,gMode));
}
