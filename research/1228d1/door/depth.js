const cast=shader(`
layout(location=0) in vec3 pos;
uniform vec3 lightPos;uniform float opening;uniform int part;
void main(){
 vec3 p=pos;
 if(part==1)p.x=min(1.101,p.x+opening*2.202);
 vec3 d=p-lightPos;float z=-d.y;
 gl_Position=vec4(d.x/1.48,d.z/1.48,z*1.004-.16,z);
}`,`void main(){}`)
function mesh(b){
 gl.bindBuffer(gl.ARRAY_BUFFER,b)
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i==3?4:3,gl.FLOAT,false,52,i*12)}
}
function submit(P,depth){
 let id=U(P,'part')
 gl.uniform1i(id,0);mesh(buf);gl.drawArrays(gl.TRIANGLES,0,depth?hull:leaf)
 gl.uniform1i(id,1)
 if(depth)gl.drawArrays(gl.TRIANGLES,proxy,stop-proxy)
 else if(gate<1)gl.drawArrays(gl.TRIANGLES,leaf,proxy-leaf)
 gl.uniform1i(id,2);mesh(person);gl.drawElements(gl.TRIANGLES,indices,gl.UNSIGNED_SHORT,0)
 mesh(equipment);gl.drawArrays(gl.TRIANGLES,0,extras)
}
function lighting(){
 let start=performance.now(),updated=lastPose!==pose
 rig(pose)
 let box=schedule()
 stats.boundVertices=updated?points+extras:0;stats.corners=updated?8:0
 stats.scoutMs=performance.now()-start
 if(!box)return
 let [x,y,r,t]=box,m=shadowSize/N
 gl.useProgram(cast);gl.bindFramebuffer(gl.FRAMEBUFFER,sunFB)
 gl.viewport(0,0,shadowSize,shadowSize);gl.enable(gl.SCISSOR_TEST);gl.scissor(m*x,m*y,m*(r-x),m*(t-y))
 gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT)
 gl.uniform3fv(U(cast,'lightPos'),source);gl.uniform1f(U(cast,'opening'),gate)
 submit(cast,true);gl.disable(gl.SCISSOR_TEST)
}
