async()=>{
 const T=await import('three'),{game:g}=study
 const {r,cam,mount,figures}=g
 const W=512,H=440
 const canvas=document.createElement('canvas');canvas.width=2*W;canvas.height=H+100
 const ctx=canvas.getContext('2d')
 const studio=new T.Scene()
 studio.add(mount);mount.position.set(0,0,0);g.shadow.visible=false
 r.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()
 const rt=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType})
 const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{photo:{value:rt.texture}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 q;uniform sampler2D photo;
 void main(){vec4 s=texture2D(photo,q);vec3 ink=mix(vec3(.005,.009,.017),vec3(.15,.20,.26),1.-smoothstep(.0,.75,distance(q,vec2(.5,.58))));
 ink*=1.-.76*exp(-dot((q-vec2(.5,.075))*vec2(4.,30.),(q-vec2(.5,.075))*vec2(4.,30.)));
 gl_FragColor=vec4(mix(ink,s.rgb,s.a),1.);
 #include <colorspace_fragment>
 }`})))
 r.setClearColor(0,0)
 window.record=j=>{
  const u=j/143,spin=Math.min(1,Math.max(0,(u-.22)/.76)),a=spin*2*Math.PI-Math.sin(spin*2*Math.PI)
  const pose=.5-.5*Math.cos(Math.min(1,u/.4)*Math.PI*2)
  cam.position.set(0,1.08,3.28);cam.lookAt(0,.95,0)
  mount.rotation.y=a
  ctx.fillStyle='#091019';ctx.fillRect(0,0,canvas.width,canvas.height)
  for(let i=0;i<2;i++){
   figures.forEach((f,k)=>f.root.visible=k===i);figures[i].update(2+6*u,pose,0)
   r.setRenderTarget(rt);r.render(studio,cam);r.setRenderTarget(null);r.render(screen,eye)
   ctx.drawImage(r.domElement,i*W,58)
   ctx.font='25px Georgia';ctx.fillStyle='#ffe6bd';ctx.fillText(i?'Flint':'Reed',i*W+24,38)
   ctx.font='13px monospace';ctx.fillStyle='#bdcad6';ctx.fillText(i?'34,430 triangles    /    17 draws':'51,838 triangles    /    18 draws',i*W+218,36)
  }
  ctx.fillStyle='#0b101b';ctx.fillRect(W-1,58,2,H)
  ctx.fillStyle='#b5c6d9';ctx.fillText('KUROTANI    /    THE SWORDSMAN       +       04A     ·     STUDIO',24,H+84)
  ctx.fillStyle='#fac284';ctx.fillText('Stance   '+Math.round(100*pose)+'%      Turn   '+Math.round(a*180/Math.PI)+'°',735,H+84)
  return canvas.toDataURL('image/jpeg',.96)
 }
}
