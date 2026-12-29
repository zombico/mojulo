// Resolve subpixel edges after the view comes to rest. Hold the relay clock
// during each short batch. Never mix history across a pose or layer change.
let samples=0,prevKey='',snapshotTime=0,stillLimit=8,accW=0,accH=0
const offsets=[[0,0],[-.25,.22],[.28,-.36],[-.39,-.16],[.35,.42],[-.13,-.43],[.09,.22],[-.42,.43],[.43,-.05]]
const frames=[0].map(()=>({fb:gl.createFramebuffer(),t:tex()}))
const blit=shader(`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0,1);}`,`
in vec2 uv;out vec4 col;uniform sampler2D inputFrame;void main(){col=texture(inputFrame,uv);}`)
function sampleCamera(){
 let key=[px,py,pitch,yaw,bob.toFixed(4),W,H,charge,layer,mode,lite].join(',')
 if(key!==prevKey||dirty||touring||lite||stillLimit===1){samples=0;snapshotTime=time;prevKey=key}
 if(samples>=stillLimit)snapshotTime=time;let [x,y]=offsets[samples%stillLimit]
 gl.uniform2f(U(orbital,'jitter'),x*2/W,y*2/H);gl.uniform1f(U(orbital,'clock'),snapshotTime)
}
function prepareFilm(){
 if(accW!==W||accH!==H){
 for(let a of frames){
 gl.bindFramebuffer(gl.FRAMEBUFFER,a.fb);gl.bindTexture(gl.TEXTURE_2D,a.t)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,a.t,0)
 }
 accW=W;accH=H}
 gl.bindFramebuffer(gl.FRAMEBUFFER,frames[0].fb)
 if(samples){gl.enable(gl.BLEND);gl.blendColor(0,0,0,1/min(stillLimit,samples+1));gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA)}
}
function present(){
 gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.useProgram(blit);bind(blit,'inputFrame',0,frames[0].t);gl.drawArrays(gl.TRIANGLES,0,3)
 samples++
}
