// L1 is a stationary free look. Keep follow camera state separate so releasing
// the button even at a steep angle restores the player's original framing.
export function lookInput(keys,pad){
 const axis=v=>Math.sign(v)*Math.max(0,Math.abs(v)-.18)/.82;
 const held=k=>Number(keys.has(k));
 const shoulder=pad?.mapping==='standard'&&pad.buttons[4]?.pressed;
 return {
  active:!!(held('KeyL')||held('KeyQ')||shoulder),
  pan:held('ArrowRight')-held('ArrowLeft')+(shoulder?axis(pad.axes[2]||0):0),
  tilt:held('ArrowUp')-held('ArrowDown')-(shoulder?axis(pad.axes[3]||0):0)
 };
}

// Meter-space boxes [x,y,z,halfWidth,halfDepth,halfHeight,strength].
// Reconstruct the visible surface once, including instanced props. A hidden
// object cannot colour the wall in front of it. Allocate only on first use.
export function makeLook(T,renderer,capacity){
 const eye=new T.PerspectiveCamera(75,1,.035,220);
 eye.up.set(0,0,1);
 const screen=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const size=new T.Vector2(),inverse=new T.Matrix4();
 const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)});
 const vectors=()=>Array.from({length:capacity},()=>new T.Vector4());
 const regions=vectors(),extent=vectors();
 const material=new T.ShaderMaterial({
  depthTest:true,depthWrite:true,
  uniforms:{photo:{value:target.texture},depthMap:{value:target.depthTexture},
   unproject:{value:inverse},regions:{value:regions},extent:{value:extent},pulse:{value:0}},
  defines:{LIMIT:capacity},
  vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 st;
   uniform sampler2D photo,depthMap;
   uniform mat4 unproject;
   uniform vec4 regions[LIMIT],extent[LIMIT];
   uniform float pulse;
   void main(){
    vec3 rgb=texture2D(photo,st).rgb;
    vec3 clip=vec3(st,texture2D(depthMap,st).r)*2.-1.;
    gl_FragDepth=clip.z*.5+.5;
    vec4 world=unproject*vec4(clip,1.);
    vec3 p=world.xyz/world.w;
    float hit=0.;
    for(int i=0;i<LIMIT;i++){
     vec3 d=abs(p-regions[i].xyz)-extent[i].xyz;
     if(max(max(d.x,d.y),d.z)<=0.)hit=max(hit,regions[i].w);
    }
    float l=dot(rgb,vec3(.30,.58,.12));
    float gray=pow(l,.78);
    vec3 green=vec3(.09,.86,.31)*(.35+gray*.86+pulse)+vec3(.38,.15,.32)*l;
    vec3 result=mix(vec3(gray),green,hit);
    result*=1.-.53*smoothstep(.39,1.67,dot(clip.xy,clip.xy));
    gl_FragColor=vec4(result,1.);
    #include <colorspace_fragment>
   }`
 });
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);
 screen.add(quad);
 function draw(scene,boxes,time,overlay){
  renderer.getDrawingBufferSize(size);
  target.setSize(size.x,size.y);
  eye.aspect=size.x/size.y;eye.updateProjectionMatrix();
  renderer.setRenderTarget(target);renderer.render(scene,eye);
  renderer.setRenderTarget(null);
  inverse.multiplyMatrices(eye.matrixWorld,eye.projectionMatrixInverse);
  boxes.forEach(([x,y,z,w,d,h,a],i)=>{
   regions[i].set(x,y,z,a);extent[i].set(w,d,h,0);
  });
  for(let i=boxes.length;i<capacity;i++)regions[i].w=0;
  material.uniforms.pulse.value=.046*Math.sin(time*3.6);
  renderer.render(screen,flat);
  // Preserve scene depth for coloured overlays such as drifting scents.
  if(overlay){
   const clear=renderer.autoClear;renderer.autoClear=false;
   try{renderer.render(overlay,eye)}finally{renderer.autoClear=clear}
  }
 }
 return {eye,draw,dispose(){target.dispose();material.dispose();quad.geometry.dispose()}};
}
