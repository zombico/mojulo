import {body as meadow} from '../grass-study/shader.js';
// The same light-space projection is used for casting and receiving.
const light=`
vec3 dir=vec3(cos(sun.x)*cos(sun.y),sin(sun.x)*cos(sun.y),sin(sun.y));
vec3 side=vec3(sin(sun.x),-cos(sun.x),0.0);
vec3 vertical=cross(side,dir);
vec3 deltaLight=POINT-vec3(0.0,5.0,1.5);
vec3 q=vec3(dot(deltaLight,side)/22.0,dot(deltaLight,vertical)/22.0,-dot(deltaLight,dir)/48.0)+vec3(0.5);
`;
export const body=meadow.replace('vec3 rel=',`
if(pos.w>5.5){
  p=base.xyz+base.w*vec3(pos.x*attr.x-pos.y*attr.y,pos.x*attr.y+pos.y*attr.x,pos.z);
  float sway=sin(1.55*cam.w+p.y*0.73+base.x)*eye.w;
  p.x+=sway*pos.z*pos.z*0.0022;
  if(pos.w>6.5){
    p.x+=eye.w*(1.0-mat.y)*0.064*sin(3.1*cam.w+p.x+p.z);
    leafUV.w=4.0;
    color=vec3(mat.z*(0.67+0.42*(1.0-mat.y)+attr.z));
  }else{
    color=color*(0.82+0.12*sin(57.0*p.x+21.0*p.y+sin(p.z*4.0)));
  }
}
vec3 rel=`)+`
if(sun.z<0.0){
  ${light.replace('POINT','p')}
  clip=vec4(q.xy*2.0-vec2(1.0),q.z,1.0);
}
`;
export const blade=`
if(uv.z<3.5 || uv.z>6.5){
  vec4 ink=sampleSpray(clamp(uv.xy,vec2(0.002),vec2(0.998)),uv.w);
  if(ink.a<0.4){discard;}
  result=ink.rgb*c;
}
if(uv.z<4.5){
  float patchy=sin(world.y*0.74+world.x*1.3)+0.5*cos(world.y*2.1-world.x);
  float shade=1.0-0.54*controls.w*exp(-3.0*length(world.xy-controls.xy));
  result=result*shade*(0.92+0.09*patchy)+vec3(0.046,0.018,0.0)*patchy;
}
if(sun.z>0.5){
  ${light.replace('POINT','world')}
  float coverage=1.0;
  if(max(abs(q.x-0.5),abs(q.y-0.5))<0.498){
    q.z-=0.00063;
    if(flags.x>0.5 && ((uv.z>3.5 && uv.z<4.5) || sun.z>2.5)){
      coverage*=0.22+0.78*visibility(q,0.0);
    }
    if(flags.y>0.5){coverage*=visibility(q,1.0);}
    if(flags.z>0.5 && sun.z>2.5){coverage*=visibility(q,2.0);}
  }
  float low=1.0-sin(sun.y);
  vec3 ambient=vec3(0.53,0.58,0.67);
  vec3 beam=vec3(0.64,0.52,0.38);
  if(sun.z>2.5){
    ambient=vec3(0.36,0.44,0.57)+vec3(0.085,0.09,0.032)*smoothstep(0.0,2.0,world.z);
    beam=vec3(0.84,0.65,0.44)+vec3(0.15,-0.07,-0.16)*low;
  }
  result=result*(ambient+beam*coverage);
  if(sun.z>1.5 && (uv.z<3.5 || uv.z>6.5)){
    float back=pow(max(0.0,dot(normalize(world-eye.xyz),dir)),2.0);
    float thin=0.18+0.82*(1.0-uv.y);
    result+=vec3(0.43,0.26,0.075)*thin*coverage*(0.13+back*1.35);
  }
}
float mist=smoothstep(3.0,24.0,length(world-eye.xyz));
result=mix(result,vec3(0.915,0.875,0.68),0.8*mist);
`;
