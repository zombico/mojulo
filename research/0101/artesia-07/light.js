// AR09F. Shared cues for the actors, practical lights and finishing pass.
// The painted surfaces have no normals in several of the earlier exports.
// Let connected surfaces share a normal. Keep intentional creases and use
// the visible triangle for older unindexed costume parts after skinning.
function lantern9(){
 const U=value=>({value}),V=(...a)=>new T.Vector3(...a)
 const enabled=U(1),key=U(V()),edge=U(V()),source=U(V()),bounce=U(V()),colour=U(V()),gain=U(1)
 const frame=U(null),glow=U(null),px=U(new T.Vector2()),tint=U(V()),bloom=U(1),falloff=U(.24)
 const painted=new WeakSet(),structures=new WeakSet()
 function bind(group){
  if(structures.has(group))return
  structures.add(group)
  group.traverse(o=>{
   const m=o.material
   if(!m||!m.isMeshBasicMaterial||m.transparent)return
   if(o.geometry?.attributes?.position&&!o.geometry.attributes.normal)o.geometry.computeVertexNormals()
   if(painted.has(m))return
   painted.add(m)
   const before=m.onBeforeCompile
   const style=o.isSkinnedMesh?m.customProgramCacheKey():'static'
   m.customProgramCacheKey=()=>'celCurve9'+style
   m.onBeforeCompile=function(shader,r){
    before.call(this,shader,r)
    Object.assign(shader.uniforms,{source9:source,key9:key,edge9:edge,bounce9:bounce,colour9:colour,strength9:gain,active9:enabled})
    shader.vertexShader='varying vec3 eye9,curve9;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     eye9=mvPosition.xyz;
     #ifdef USE_SKINNING
      curve9=normalMatrix*objectNormal;
     #else
      curve9=normalize(normalMatrix*normal);
     #endif`)
    shader.fragmentShader=`varying vec3 eye9,curve9;
     uniform vec3 source9,key9,edge9,bounce9,colour9;
     uniform float active9,strength9;
     `+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 face9=normalize(cross(dFdx(eye9),dFdy(eye9)));
     vec3 view9=normalize(-eye9);
     if(dot(curve9,curve9)>.02){
      vec3 n=normalize(curve9);
      if(dot(n,face9)<0.)n=-n;
      face9=normalize(mix(face9,n,.88));
     }
     float cos9=abs(dot(face9,view9));
     float facing9=dot(face9,key9);
     float side9=smoothstep(-.13,.19,facing9);
     float light9=.64*side9+.36*smoothstep(.05,.97,facing9);
     vec3 rad9=source9-eye9;
     float d9=dot(rad9,rad9);
     float hit9=smoothstep(-.28,.37,dot(normalize(rad9),face9))*strength9/(1.+d9*.135);
     float line9=smoothstep(.48,.94,1.-cos9)*(.13+.87*smoothstep(-.39,.56,facing9));
     vec3 paint9=outgoingLight;
     vec3 lit9=paint9*(mix(bounce9,colour9,light9)+edge9*hit9);
     lit9+=colour9*(.09+.49*sqrt(paint9))*line9+hit9*edge9*(.025+.36*line9);
     outgoingLight=mix(paint9,lit9,active9);
     #include <opaque_fragment>`)
   }
   m.needsUpdate=true
  })
 }
 function focus(cam,direction,warm,cold,where,spill,power){
  cam.updateMatrixWorld()
  key.value.set(...direction).transformDirection(cam.matrixWorldInverse)
  colour.value.set(...warm);bounce.value.set(...cold)
  source.value.set(...where).applyMatrix4(cam.matrixWorldInverse)
  gain.value=power;edge.value.set(...spill)
 }
 const sheet=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;sheet.add(quad)
 function pass(body){
  return new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{frame,glow,px,tint,bloom,falloff},
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 v;
    uniform sampler2D frame,glow;uniform vec2 px;uniform vec3 tint;uniform float bloom,falloff;
    vec3 hot(vec2 a){vec3 c=texture2D(frame,a).rgb;return c*c*smoothstep(.69,1.03,max(max(c.r,c.b),c.g))*(.36+.64*dot(c,vec3(.25,.65,.10)));}
    void main(){${body}}`})
 }
 const down=pass(`
  vec2 r=px*1.7;
  vec3 c=hot(v)+hot(v+r)+hot(v-r)+hot(v+vec2(r.x,-r.y))+hot(v-vec2(r.x,-r.y));
  gl_FragColor=vec4(c*.2,1.);`)
 const soften=pass(`
  vec2 r=vec2(px.x*5.,0.);
  vec3 a=texture2D(glow,v).rgb*.22;
  for(int i=1;i<=4;i++){
   vec2 s=r*(float(i)*1.85-.52);
   a+=(texture2D(glow,v+s).rgb+texture2D(glow,v-s).rgb)*(.19-.037*float(i));
  }
  gl_FragColor=vec4(a,1.);`)
 const finish=pass(`
  vec2 r=vec2(0.,px.y*5.);
  vec3 a=texture2D(glow,v).rgb*.22;
  for(int i=1;i<=4;i++){
   vec2 s=r*(float(i)*1.85-.52);
   a+=(texture2D(glow,v+s).rgb+texture2D(glow,v-s).rgb)*(.19-.037*float(i));
  }
  vec3 c=texture2D(frame,v).rgb;
  float y=dot(c,vec3(.247,.65,.103));
  vec3 cool=vec3(.81,.88,1.025);
  vec3 tone=mix(cool,tint,smoothstep(.09,.82,y));
  c=(c-.38)*1.105+.377;
  c=mix(vec3(y),c,1.065)*tone;
  c+=vec3(.025,.032,.073)*(1.-smoothstep(.02,.48,y));
  c+=bloom*a*(1.-.57*max(c,vec3(0.)));
  vec2 corner=2.*v-1.;
  c*=1.-falloff*smoothstep(.26,1.92,dot(corner,corner));
  gl_FragColor=vec4(c,1.);`)
 let bright,blur
 function pass9(renderer,scene,cam,palette,amount=.58,shade=.29){
  renderer.render(scene,cam)
  if(!enabled.value)return
  const {width:w,height:h}=renderer.domElement
  if(!frame.value||px.value.x!==1/w||px.value.y!==1/h){
   frame.value?.dispose();bright?.dispose();blur?.dispose()
   frame.value=new T.FramebufferTexture(w,h)
   const small=()=>new T.WebGLRenderTarget(Math.ceil(w/5),Math.ceil(h/5),{depthBuffer:false,stencilBuffer:false})
   bright=small();blur=small();px.value.set(1/w,1/h)
  }
  tint.value.set(...palette);bloom.value=amount;falloff.value=shade
  renderer.copyFramebufferToTexture(frame.value)
  const draw=(m,target,src)=>{quad.material=m;glow.value=src;renderer.setRenderTarget(target);renderer.render(sheet,camera)}
  draw(down,bright,null);draw(soften,blur,bright.texture);draw(finish,null,blur.texture)
 }
 // A camera-facing shaft fixed between two world points. Opaque objects
 // depth-test the shaft, so it passes behind actors and masonry.
 function shaft(parent,top,base,w,d,hex,energy){
  const color=new T.Color(hex),a=V(...top),b=V(...base)
  const strength=U(energy),clock=U(0)
  const mat=new T.ShaderMaterial({uniforms:{top9:U(a),floor9:U(b),width9:U(new T.Vector2(w,d)),hue9:U(color),strength,clock},
   vertexShader:`varying vec2 p;uniform vec3 top9,floor9;uniform vec2 width9;
   void main(){p=uv;vec3 point=mix(floor9,top9,uv.y);vec3 side=normalize(cross(top9-floor9,cameraPosition-point));
    point+=side*(uv.x-.5)*mix(width9.y,width9.x,uv.y);gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`,
   fragmentShader:`varying vec2 p;uniform vec3 hue9;uniform float strength,clock;
   void main(){
    float a=p.x+.008*sin(clock*.39+p.y*.62);
    float streak=.79+.12*sin(a*40.+clock*.26)+.09*sin(a*72.-clock*.17);
    float t=smoothstep(.0,.24,p.y)*(1.-smoothstep(.76,1.,p.y));
    float e=1.-smoothstep(.09,.51,abs(a-.5));
    gl_FragColor=vec4(hue9,strength*streak*e*t);
   }`,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true})
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),mat);mesh.frustumCulled=false;parent.add(mesh)
  return (t,k=1,h=hex)=>{mesh.visible=!!enabled.value&&k>0;clock.value=t;strength.value=energy*k;color.setHex(h)}
 }
 return {enabled,bind,focus,pass9,shaft}
}
const lighting9=lantern9()
