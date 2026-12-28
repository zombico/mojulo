// Two orthographic projections of fixed geometry. The caller supplies metres,
// a list of {mesh,geometry?} and the material response. No view camera or clock.
// A shape can cast at full detail even when its visible mesh uses fewer triangles.
export function staticSun(T,renderer,{wide,near,resolution,range,casters}){
  const size=resolution,half=size/2
  const windowOK=w=>w?.center?.length===3&&w.center.every(Number.isFinite)&&
    [w.width,w.height,w.bias].every(v=>Number.isFinite(v)&&v>0)
  if(!windowOK(wide)||!windowOK(near)||!Number.isFinite(range)||range<=1||
    !Number.isInteger(size)||size%2||size<16||typeof casters!=='function')
    throw Error('Invalid static sun projection')
  const u={keyDir:{value:new T.Vector3()},ridgeDepth:{value:null},
    smallVP:{value:new T.Matrix4()},wideVP:{value:new T.Matrix4()}}
  const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,1,range*2)
  const solid=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
  const prior=new T.Vector3()
  let depth=null,dirty=true
  function update(){
    const dir=u.keyDir.value
    if(!dirty&&prior.equals(dir))return false
    if(!(Math.abs(dir.lengthSq()-1)<1e-5))throw Error('Expected a unit direction to the sun')
    if(!depth){
      const tex=new T.DepthTexture(size+half,size,T.UnsignedIntType)
      tex.minFilter=tex.magFilter=T.NearestFilter
      depth=new T.WebGLRenderTarget(size+half,size,{depthTexture:tex})
      u.ridgeDepth.value=tex
    }
    if(dirty){
      scene.clear()
      for(const {mesh,geometry=mesh.geometry} of casters()){
        const copy=new T.Mesh(geometry,solid)
        mesh.updateWorldMatrix(true,false)
        copy.matrix.copy(mesh.matrixWorld);copy.matrixAutoUpdate=false
        scene.add(copy)
      }
    }
    const save=renderer.getRenderTarget(),auto=renderer.autoClear
    renderer.autoClear=false
    try{
      depth.viewport.set(0,0,size+half,size)
      renderer.setRenderTarget(depth);renderer.clearDepth()
      for(const close of [false,true]){
        const w=close?near:wide,aim=new T.Vector3(...w.center)
        eye.right=w.width/2;eye.top=w.height/2;eye.left=-eye.right;eye.bottom=-eye.top
        eye.updateProjectionMatrix()
        eye.position.copy(aim).addScaledVector(dir,range)
        eye.lookAt(aim);eye.updateMatrixWorld()
        const m=close?u.smallVP:u.wideVP
        m.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
        depth.viewport.set(close?size:0,0,close?half:size,size)
        renderer.setRenderTarget(depth);renderer.render(scene,eye)
      }
      prior.copy(dir);dirty=false
    }finally{renderer.setRenderTarget(save);renderer.autoClear=auto}
    return true
  }
  function dispose(){
    scene.clear();solid.dispose();depth?.dispose()
    depth=null;u.ridgeDepth.value=null;dirty=true
  }
  // Direct light only. Reflections, contact and lamps survive full occlusion.
  const library=`
 uniform vec3 keyDir;
 uniform mat4 wideVP,smallVP;
 uniform sampler2D ridgeDepth;
 float litTap(vec2 p,float d){return step(d,texture2D(ridgeDepth,p).r);}
 float sunVisibility(vec3 p,vec3 n){
  vec3 v=(smallVP*vec4(p,1.)).xyz;
  bool close=max(abs(v.x),abs(v.y))<.99;
  float width=close?float(${near.bias}):float(${wide.bias});
  float inv=clamp(dot(n,keyDir),0.,1.);
  vec3 q=p+width*(n*(.42+.92*(1.-inv))+keyDir*.64);
  v=close?(smallVP*vec4(q,1.)).xyz:(wideVP*vec4(q,1.)).xyz;
  if(max(abs(v.x),abs(v.y))>.997)return 1.;
  v=.5*v+.5;
  vec2 uv=vec2(close?(2.+v.x)/3.:v.x*2./3.,v.y);
  vec2 off=vec2(1./${size+half}.,1./${size}.);
  float pen=litTap(uv,v.z)*2.;
  pen+=litTap(uv+vec2(.19,.67)*off,v.z);
  pen+=litTap(uv+vec2(.71,-.24)*off,v.z);
  pen+=litTap(uv+vec2(-.29,-.7)*off,v.z);
  pen+=litTap(uv+vec2(-.67,.27)*off,v.z);
  return pen/6.;
 }
 `
  return {uniforms:u,library,update,invalidate(){dirty=true},dispose}
}
