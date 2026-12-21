uniform sampler2D nearTex,farTex,skyTex;
uniform mat4 nearVP,farVP,skyVP;
uniform bool nearOn,farOn,skyOn;
float shade(sampler2D tex,mat4 vp,vec3 point,vec3 normal,float size,float bias){
 vec4 proj=vp*vec4(point+normal*.013,1.);
 if(proj.w<=0.)return 0.;
 vec3 q=proj.xyz/proj.w*.5+.5;
 if(any(lessThan(q,vec3(.001)))||any(greaterThan(q,vec3(.999))))return 0.;
 vec2 edge=min(q.xy,1.-q.xy);
 float amount=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  float depth=texture2D(tex,q.xy+vec2(float(i),float(j))*1.35/size).x;
  amount+=smoothstep(bias,bias*2.3,q.z-depth);
 }
 return amount/9.*smoothstep(.003,.055,min(edge.x,edge.y));
}
