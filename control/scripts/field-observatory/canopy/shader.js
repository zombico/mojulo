import {leaves} from './spray.js';
export const foliageVertex=`
vec3 p=pos.xyz;
vec3 color=mat.xyz;
vec4 leafUV=vec4(mat.xyz,pos.w);
if(pos.w>0.5){
  float az=base.w;
  float inc=attr.x;
  if(pos.w>1.5){leafUV.z=attr.w;}
  if(pos.w<1.5 && fract(floor(attr.w/exp2(mat.w))*.5)>.25){leafUV.z=0.0;}
  vec3 right=vec3(-sin(az),cos(az),0.0);
  vec3 up=vec3(cos(az)*cos(inc),sin(az)*cos(inc),sin(inc));
  vec3 n=cross(right,up);
  float lift=pos.z;

  vec2 local=pos.xy;
  if(pos.w<1.5 && controls.y>0.0){
    float fade=smoothstep(controls.y,controls.y+controls.z,distance(base.xyz,eye.xyz));
    // Undo the shortened, tilted midrib at the outer edge so both
    // representations meet at the same flat SVG leaf coordinates.
    float rank=floor(mat.w*.5);
    float len=.435-.004*rank*rank;
    float extra=len-sqrt(len*len-pow(abs(.118*sin(mat.w*2.3)),2.0));
    float side=fract(mat.w*.5)*4.0-1.0;
    float turn=side*(1.31-.106*rank+.05*sin(mat.w*5.0));
    local+=vec2(sin(turn),cos(turn))*extra*mat.y*fade;
    lift*=1.0-fade;
  }
  p=base.xyz+attr.y*(local.x*right+local.y*up+lift*n);
  float sun=.5+.5*cos(az+controls.x+2.3);
  float light=clamp(.11+.095*p.z+.29*sun+.16*pos.y+attr.z+.075*length(base.xy)-.46,0.0,1.0);
  color=mix(vec3(.048,.155,.135),vec3(.66,.76,.25),light*light);
  if(pos.w>3.5){
    leafUV=vec4(mat.xy,1.0,1.0);
    color=mix(vec3(.76,.26,.028),vec3(1.0,.77,.15),.5+.5*sin(attr.z));
  }
}
`;
export const body=foliageVertex+`
float cs=cos(controls.x);
float sn=sin(controls.x);
float horiz=p.x*cs-p.y*sn;
float depth=p.x*sn+p.y*cs;
vec4 clip=vec4((horiz-eye.x)*cam.y,((p.z-eye.y)*.985+depth*.172)*cam.z,.48+(depth*.985-p.z*.172)*.038,1.0);
`;
const outline=`
if(t>=0.0 && t<=1.0 && abs(x)<1.0){
  float edge=sqrt(max(0.0,4.0*t*(1.0-t)))*(.78+.20*cos(31.416*t));
  if(abs(x)<edge){
    shade=mix(tone,1.14,1.0-smoothstep(.012,.05,abs(x)));
  }
}`;
const field=leaves.map(({s,c,L,W,y,tone},j)=>`if(fract(floor(round(uv.z)/${2**j}.0)*.5)<.25){
  float dy=uv.y-${y};
  float x=((uv.x-.5)*${c}-dy*(${s}))/${W};
  float t=((uv.x-.5)*(${s})+dy*${c})/${L};
  float tone=${tone};
  ${outline}
}`).join('\n');
// Highest surviving slot wins, matching SVG paint order.
const svg=`
    float liveBits=float(uint(coverage) & (~uint(missing)));
    if(liveBits>.5){
      float slot=floor(log2(liveBits)+.00001);
      shade=.81+.17*cos(slot*13.7);
      if(fract(floor(veins/exp2(slot))*.5)>.25){shade=1.14;}
    }`;
export const leafShader=(analytic=true)=>`
if(uv.w>.5){
  float shade=0.0;
  if(uv.w<1.5){
    if(uv.z<.1){discard;}
    float x=uv.x;
    float t=uv.y;
    float tone=uv.z;
    ${outline}
  }else if(uv.w<2.5){
    vec2 sampleUV=uv.xy;
    vec4 texel=round(sampleSpray(sampleUV,0.0)*255.0);
    float coverage=texel.x+256.0*texel.y;
    float veins=texel.z+256.0*texel.w;
    float missing=round(uv.z);
    if(abs(sampleUV.x-.5)<.0045 && sampleUV.y<.67){shade=.61;}
    ${svg}
  }else{
    if(abs(uv.x-.5)<.0045 && uv.y<.67){shade=.61;}
    ${analytic?field:''}
  }
  if(shade<.01){discard;}
  result=c*shade;
}`;
export const foliagePixel=leafShader();
export const blade=foliagePixel+`else{
  float grain=.92+.08*sin(92.0*world.x+71.0*world.y+3.0*sin(world.z*5.0));
  result=c*grain;
}`;
