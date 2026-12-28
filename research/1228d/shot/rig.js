const gTarget=new T.WebGLRenderTarget(384,384,{depthTexture:new T.DepthTexture(384,384,T.UnsignedIntType)})
gTarget.depthTexture.magFilter=gTarget.depthTexture.minFilter=T.NearestFilter
const gView=new T.PerspectiveCamera(158,1,.11,38)
const gSolid=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
const gU={gDepth:{value:gTarget.depthTexture},gVP:{value:new T.Matrix4()},gLamp:{value:V()},gShape:{value:new T.Vector4()},gTime:{value:new T.Vector4()},gHot:{value:new T.Vector4()},gEmber:{value:new T.Vector4()},gMode:{value:0}}
for(const m of [rhino.style.detail,rhino.style.base]){
 Object.assign(m.uniforms,gU)
 m.fragmentShader=gemCode+'\nvec3 addedSpill;\n'+m.fragmentShader.replace('a+=vec3(1.,.54,.21)*hotspot.w/(1.+dot(p-hotspot.xyz,p-hotspot.xyz)*.008);','a+=addedSpill;').replace('gl_FragColor=vec4(haze(rgb,P),1.);',`
 addedSpill=inherit(vec3(1.,.54,.21)*hotspot.w/(1.+dot(P-hotspot.xyz,P-hotspot.xyz)*.008),P,n,E,base,chrome,ao, max(1.-step(.35,abs(M-3.)),step(6.5,M)));
 gl_FragColor=vec4(haze(rgb,P),1.);`)
 if(!m.fragmentShader.includes('a+=addedSpill;')||!m.fragmentShader.includes('addedSpill=inherit'))throw Error('body')
}
const gDiag=new T.ShaderMaterial({uniforms:{spot:{value:V()}},vertexShader:`
 varying vec3 pos,nn;
 void main(){pos=(modelMatrix*vec4(position,1.)).xyz; nn=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
fragmentShader:`uniform vec3 spot; varying vec3 pos,nn;
void main(){vec3 l=spot-pos;float d=length(l),a=dot(normalize(nn),normalize(l));
gl_FragColor=vec4(d>=2.&&d<=6.&&a>=.35?1.:0.,d>=2.&&d<=6.&&a<=0.?1.:0.,d>7.?1.:0.,1.);}`})
function lightDraw(row,t,mode){
 const a=row.v,q=t-4.04,muzzle=rhino.muzzle('backR'),axis=V(0,1,0).transformDirection(rhino.by.backR.e.matrixWorld)
 gU.gShape.value.fromArray(a)
 gU.gTime.value.set(a[4],q,a[5],a[6])
 gU.gHot.value.set(a[8],a[9],a[10],a[7])
 gU.gEmber.value.set(a[11],a[12],a[13],a[14])
 gU.gMode.value=mode
 gU.gLamp.value.copy(muzzle).addScaledVector(axis,a[15])
 gDiag.uniforms.spot.value.copy(muzzle).addScaledVector(axis,.8)
 gView.position.copy(gU.gLamp.value)
 gView.up.set(0,0,1)
 gView.lookAt(gView.position.clone().sub(axis));gView.layers.set(4);gView.updateMatrixWorld()
 gU.gVP.value.multiplyMatrices(gView.projectionMatrix,gView.matrixWorldInverse)
 world.overrideMaterial=gSolid
 renderer.setRenderTarget(gTarget);renderer.clearDepth();renderer.render(world,gView)
 const shadow=[renderer.info.render.calls,renderer.info.render.triangles]
 world.overrideMaterial=null;renderer.setRenderTarget(null)
 if(mode===3){
  const layers=cam.layers.mask,clr=renderer.getClearColor(new T.Color()).clone(),alpha=renderer.getClearAlpha()
  cam.layers.set(4);renderer.setClearColor(0x000000,1);world.overrideMaterial=gDiag
  renderer.render(world,cam);world.overrideMaterial=null;cam.layers.mask=layers;renderer.setClearColor(clr,alpha)
 }else renderer.render(world,cam)
 return {shadow,axis:axis.toArray(),lamp:gU.gLamp.value.toArray(),tri:renderer.info.render.triangles,calls:renderer.info.render.calls,spent:report.spent,muzzle:muzzle.toArray()}
}
