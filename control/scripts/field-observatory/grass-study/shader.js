export const body=`
vec3 p=pos.xyz;
vec3 color=mat.xyz;
vec4 leafUV=vec4(mat.xy,pos.w,0.0);
if(pos.w<3.5){
  vec2 dir=attr.xy;
  if(pos.w==1.0){dir=vec2(1.0,0.0);}
  vec2 off=vec2(pos.x*dir.x-pos.y*dir.y,pos.x*dir.y+pos.y*dir.x);
  vec2 delta=base.xy-controls.xy;
  float radius=length(delta);
  float behind=-delta.y*controls.z;
  float wake=exp(-5.5*delta.x*delta.x-1.45*abs(behind))*smoothstep(-0.2,0.25,behind);
  float push=controls.w*max(0.82*wake,1.0-smoothstep(0.15,0.74,radius));
  float gust=eye.w*(0.14*sin(1.78*base.x+base.y*0.65-cam.w*3.3)+0.09*sin(base.y*3.0-cam.w*2.6+attr.x)+0.13);
  float h=pos.z;
  vec2 lean=vec2(gust,0.4*gust)+push*vec2(delta.x/(abs(delta.x)+0.09),controls.z*0.45);
  p=base.xyz+base.w*vec3(off+lean*h*h,h*(1.0-0.74*push-0.2*abs(gust)));
  float tone=(0.72+0.56*h+attr.z)*(1.0-0.37*push);
  color=color*tone*vec3(1.28,1.12,0.81);
  if(pos.w>0.5){
    leafUV.w=mod(floor(attr.w+mat.z),4.0);
    color=vec3(1.02,1.0,0.87)*tone*(0.53+0.54*h);
  }
}
vec3 rel=p-eye.xyz;
float d=rel.y*cos(cam.z)-rel.z*sin(cam.z);
float up=rel.z*cos(cam.z)+rel.y*sin(cam.z);
vec4 clip=vec4(rel.x*cam.x,up*cam.y,d*1.002-0.081,d);
`.replace('mod(floor(attr.w+mat.z),4.0)','(attr.w+mat.z)-4.0*floor((attr.w+mat.z)/4.0)');
export const blade=`
if(uv.z>0.5 && uv.z<3.5){
  vec4 ink=sampleSpray(clamp(uv.xy,vec2(0.002),vec2(0.998)),uv.w);
  if(ink.a<0.4){discard;}
  result=ink.rgb*c;
}
if(uv.z<4.5){
  float patchy=sin(world.y*0.74+world.x*1.3)+0.5*cos(world.y*2.1-world.x);
  float shade=1.0-0.54*controls.w*exp(-3.0*length(world.xy-controls.xy));
  result=result*shade*(0.92+0.09*patchy)+vec3(0.046,0.018,0.0)*patchy;
}
float mist=smoothstep(3.0,24.0,length(world-eye.xyz));
result=mix(result,vec3(0.915,0.875,0.68),0.8*mist);
`;
