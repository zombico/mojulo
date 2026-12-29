const cameras=[[1.96,-5.75,1.43,-.375,.023,1.64],[.27,-2.976,1.636,-.657,-.087,2.14],[2.68,-4.65,.635,-.632,.106,1.95]]

function draw(){
 lighting()
 const [x,y,z,t,p,f]=cameras[view],yaw=t+az,pitch=p+el,P=pass
 gl.useProgram(P)
 const vec=(s,...a)=>gl.uniform3f(U(P,s),...a)
 vec('eye',x,y,z);vec('front',sin(yaw)*cos(pitch),cos(yaw)*cos(pitch),sin(pitch))
 vec('right',cos(yaw),-sin(yaw),0);vec('up',-sin(pitch)*sin(yaw),-sin(pitch)*cos(yaw),cos(pitch))
 vec('lightPos',...source);vec('warm',...mul(tint,on?1:0))
 gl.uniform4fv(U(P,'feet'),feet);gl.uniform1f(U(P,'opening'),gate)
 gl.uniform1f(U(P,'aspect'),W/H);gl.uniform1f(U(P,'lens'),f*min(1.80,max(1,1.23*H/W),1.83*H/W))
 gl.uniform2f(U(P,'res'),W,H);gl.uniform1i(U(P,'method'),method);gl.uniform1i(U(P,'space'),space)
 bind(P,'noiseTex',0,noise);bind(P,'atlas',1,atlas);bind(P,'solar',4,solar)
 gl.enable(gl.DEPTH_TEST);gl.clearColor(.013,.026,.041,0)
 for(let a of [mirror,scene]){
 gl.bindFramebuffer(gl.FRAMEBUFFER,a.fb);gl.viewport(0,0,a.w,a.h)
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform1f(U(P,'flip'),a==mirror?-1:1);bind(P,'reflection',3,a==mirror?noise:mirror.tex)
 submit(P,false);mip(a.tex)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.disable(gl.DEPTH_TEST)
 gl.useProgram(film);bind(film,'src',0,scene.tex);gl.uniform2f(U(film,'size'),W,H)
 bind(film,'depthMap',1,zScene);gl.uniform1i(U(film,'phase'),2)
 gl.drawArrays(gl.TRIANGLES,0,3)
}
