const gU={gLamp:{value:V()},gShape:{value:new T.Vector4()},gTime:{value:new T.Vector4()},gHot:{value:new T.Vector4()},gEmber:{value:new T.Vector4()},gMode:{value:0}}
for(const m of [rhino.style.detail,rhino.style.base]){
 Object.assign(m.uniforms,gU)
 m.fragmentShader=gemCode+'\nvec3 addedSpill;\n'+m.fragmentShader.replace('a+=vec3(1.,.54,.21)*hotspot.w/(1.+dot(p-hotspot.xyz,p-hotspot.xyz)*.008);','a+=addedSpill;').replace('gl_FragColor=vec4(haze(rgb,P),1.);',`
 addedSpill=inherit(vec3(1.,.54,.21)*hotspot.w/(1.+dot(P-hotspot.xyz,P-hotspot.xyz)*.008),P,n,E,base,chrome,ao, max(1.-step(.35,abs(M-3.)),step(6.5,M)));
 gl_FragColor=vec4(haze(rgb,P),1.);`)
 if(!m.fragmentShader.includes('a+=addedSpill;')||!m.fragmentShader.includes('addedSpill=inherit'))throw Error('body')
}
const lightValues=[4.8, 0.105, 3.85, 2.55, 29, 0.11, 0.18, 0.3, 1, 0.795, 0.436, 1, 0.28, 0.055, 0.96, 0.77]
function illuminate(t,p,q){
 const a=lightValues,mode=1,muzzle=rhino.muzzle('backR'),axis=V(0,1,0).transformDirection(rhino.by.backR.e.matrixWorld)
 gU.gShape.value.fromArray(a)
 gU.gTime.value.set(a[4],q,a[5],a[6])
 gU.gHot.value.set(a[8],a[9],a[10],a[7])
 gU.gEmber.value.set(a[11],a[12],a[13],a[14])
 gU.gMode.value=mode
 gU.gLamp.value.copy(muzzle).addScaledVector(axis,a[15])
}
