// UVs cover half a circumference per tile. Sample only its central vertical band.
export function trunk(){
  const out=[],sides=72,levels=12;
  function vertex(i,j){
    const a=i/sides*2*Math.PI,z=j/levels*1.36-.68;
    const radius=.435-.018*z+.009*Math.cos(7*a-z)+.006*Math.sin(11*a+2*z)+.004*Math.cos(19*a-z);
    const x=radius*Math.sin(a),y=-radius*Math.cos(a);
    out.push(x,y,z,0,i/sides*2+.32,.5-z/1.36659,Math.sin(a),-Math.cos(a));
  }
  for(let i=0;i<sides;i++)for(let j=0;j<levels;j++){
    vertex(i,j);vertex(i+1,j);vertex(i+1,j+1);vertex(i,j);vertex(i+1,j+1);vertex(i,j+1);
  }
  return new Float32Array(out);
}
export const body=`
float cs=cos(controls.x);
float sn=sin(controls.x);
vec3 p=pos.xyz;
float x=p.x*cs-p.y*sn;
float d=p.x*sn+p.y*cs;
vec4 clip=vec4(x*cam.y,p.z*cam.z,.5+d*.8,1.0);
vec3 color=vec3(.435,.356,.289);
vec4 leafUV=vec4(mat.xy,mat.z*cs-mat.w*sn,mat.z*sn+mat.w*cs);
`;
export const current=`
  float stripe=world.x*31.0+world.y*26.0+2.0*sin(world.z*2.0+world.y*7.0)+3.0*sin(world.x*11.0-world.y*7.0);
  float grain=1.0-smoothstep(2.0,13.0,distance(world,eye.xyz));
  result=c*(1.0+grain*(.043*sin(stripe)+.027*sin(stripe*2.13)));
`;
export const sampled=`
  float layer=controls.w-1.0;
  vec4 bark=sampleSpray(uv.xy,layer);
  result=bark.rgb;
`;
export const relief=`
  vec2 stepX=vec2(.001953125,0.0);
  vec2 stepY=vec2(0.0,.001953125);
  float gx=sampleSpray(uv.xy+stepX,layer).w-sampleSpray(uv.xy-stepX,layer).w;
  float gy=sampleSpray(uv.xy+stepY,layer).w-sampleSpray(uv.xy-stepY,layer).w;
  vec3 across=vec3(-normal.y,normal.x,0.0);
  normal=normalize(normal+controls.z*(-gx*across+vec3(0.0,0.0,gy)));
  result*=.67+.44*bark.w;
`;
export const blade=`
vec3 normal=normalize(vec3(uv.zw,0.0));
if(controls.w<.5){${current}}else{
${sampled}
if(controls.w>2.5){${relief}}
}
vec3 light=normalize(vec3(sin(controls.y),-cos(controls.y),.54));
float diffuse=max(0.0,dot(normal,light));
float rim=pow(1.0-clamp(-normal.y,0.0,1.0),3.0);
result*=vec3(.41,.455,.48)+vec3(.93,.86,.73)*diffuse;
result+=vec3(.144,.134,.093)*rim;
`;
