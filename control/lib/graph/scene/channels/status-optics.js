// Separate the transmitted image from the additive surface. Both the water
// and status channels use the same capture, with every lens hidden in it.
export function mountLens(T,scene,shared,shield,gain){
  const heat=!shield;
  const geometry=shield?shield.geometry:new T.SphereGeometry(1,32,20);
  const U={
    image:shared.uAqScene,depthMap:shared.uAqDepth,res:shared.uAqRes,ready:shared.uAqHasDepth,
    clock:{value:0},power:{value:0},opacity:{value:0},
    ...(shield?{ripples:shield.material.uniforms.uRip}:{})
  };
  const material=new T.ShaderMaterial({
    uniforms:U,transparent:true,depthWrite:false,
    vertexShader:`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 N;
varying vec3 V;
varying vec3 P;
void main(){
 P=position;
 N=normalMatrix*normal;
 vec4 eye=modelViewMatrix*vec4(position,1.);
 V=-eye.xyz;
 gl_Position=projectionMatrix*eye;
 #include <logdepthbuf_vertex>
}`,
    fragmentShader:`#include <logdepthbuf_pars_fragment>
uniform sampler2D image,depthMap;
uniform vec2 res;
uniform float clock,power,opacity,ready;
varying vec3 N;
varying vec3 V;
varying vec3 P;
${heat?'':'uniform vec4 ripples[4];'}
void main(){
 #include <logdepthbuf_fragment>
 if(ready<.5)discard;
 vec2 uv=gl_FragCoord.xy/res;
 vec3 n=normalize(N),ray=-normalize(V);
 float angle=max(0.,-dot(ray,n));
 float mask=smoothstep(.015,.27,angle);
 ${heat?`
 float band=12.*P.z-clock*6.;
 float wave=sin(band+3.*P.x)+.54*sin(1.64*band-7.*P.y);
 vec2 shift=vec2(wave,cos(band+4.*P.y)*.43)*.011;
 mask*=smoothstep(-.88,.2,P.z)*(1.-smoothstep(.4,.96,angle));`:`
 vec3 through=refract(ray,n,1./1.19);
 vec2 shift=(through.xy-ray.xy)*.114;
 for(int j=0;j<4;j++){
   if(ripples[j].w<0.)continue;
   vec3 d=normalize(ripples[j].xyz);
   float age=ripples[j].w;
   float u=acos(clamp(dot(normalize(P),d),-1.,1.))-age*2.4;
   shift+=n.xy*.023*sin(u*21.)*exp(-u*u*18.-age*2.);
 }
 mask*=smoothstep(0.,.08,P.z);`}
 shift.x*=res.y/res.x;
 vec2 sampleAt=clamp(uv+shift*power,vec2(.001),vec2(.999));
 // Reject a displaced sample in front of this surface, including log depth.
 #ifdef USE_LOGDEPTHBUF
   float front=gl_FragDepth;
 #else
   float front=gl_FragCoord.z;
 #endif
 if(texture2D(depthMap,sampleAt).x+.00001<front)discard;
 gl_FragColor=vec4(texture2D(image,sampleAt).rgb,mask*opacity);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
  });
  const lens=new T.Mesh(geometry,material);
  lens.renderOrder=shield?14:3;
  lens.visible=false;lens.raycast=()=>{};
  scene.add(lens);shared.meshes.push(lens);
  function draw(cc,t,fade,show){
    lens.visible=show&&fade>.01&&t>=0;
    U.clock.value=t;U.power.value=gain;U.opacity.value=fade*(heat?.72:.92);
    if(shield){
      lens.position.copy(shield.position);lens.scale.copy(shield.scale);
    }else{
      const k=Math.min(1,Math.sqrt(Math.max(0,t)/.32));
      lens.position.set(cc[0],cc[1],cc[2]+1.28);
      lens.scale.set(1.24*k,1.24*k,1.55*k);
    }
  }
  function dispose(){
    const i=shared.meshes.indexOf(lens);
    if(i>=0)shared.meshes.splice(i,1);
    scene.remove(lens);material.dispose();if(heat)geometry.dispose();
  }
  return {draw,dispose};
}
