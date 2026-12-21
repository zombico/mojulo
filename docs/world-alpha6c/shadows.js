// Bake each static depth map once from real geometry. Coordinates here use
// Three.js axes. No reference raster, screen mask or camera-relative texture.
function project(geometry){
 const uniforms={}
 const pass=new T.Scene()
 const depth=new T.MeshDepthMaterial({side:T.DoubleSide})
 pass.add(new T.Mesh(geometry,depth))
 const views={
  near:[[-3.45,3.2,-11],[-4.16,.7,-10.53]],
  far:[[-4.4,2.85,-19.5],[-5.6,.39,-18.3]],
  sky:[[8,14,-20],[-4,1,-13]]
 }
 for(const [name,[from,to]] of Object.entries(views)){
  const on=permitted.maps.includes(name),ortho=name==='sky'
  const size=ortho?2048:1024
  const eye=ortho?new T.OrthographicCamera(-11,11,11,-11,.1,42):new T.PerspectiveCamera(140,1,.57,10)
  eye.position.set(...from);eye.lookAt(...to);eye.updateMatrixWorld()
  let target
  if(on){
   target=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType)})
   renderer.setRenderTarget(target)
   renderer.render(pass,eye)
   renderer.setRenderTarget(null)
  }
  uniforms[name+'Tex']={value:target?.depthTexture??null}
  uniforms[name+'VP']={value:new T.Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)}
  uniforms[name+'On']={value:on}
 }
 return uniforms
}
