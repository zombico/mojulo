import * as T from 'three'
// Use one geometry for pieces that share a transform. Each hinge, boat,
// plank and chime stays independently movable. Poses stay authoritative.
export function settle(scene){
 const groups=[]
 scene.traverse(o=>{if(o.isGroup)groups.push(o)})
 const mat=new T.ShaderMaterial({vertexColors:true,vertexShader:`
 attribute float glow; varying vec3 tint,N,P; varying float fire;
 void main(){ tint=color;fire=glow;N=mat3(modelMatrix)*normal;
 P=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 fragmentShader:`varying vec3 tint,N,P; varying float fire;
 void main(){vec3 n=normalize(N),V=normalize(cameraPosition-P);
 float key=max(0.,dot(n,normalize(vec3(.59,.6,-.42))));
 float sky=max(0.,dot(n,normalize(vec3(-.2,.5,1.))));
 float rim=pow(1.-min(1.,abs(dot(n,V))),3.);
 vec3 c=tint*(vec3(.52,.43,.55)+vec3(1.31,.82,.52)*key+sky*vec3(.52,.84,1.43));
 c+=rim*vec3(.091,.113,.15)+vec3(.021,.012,.008)*key;
 gl_FragColor=vec4(mix(c,tint,fire),1.);}`})
 for(let g of groups){
  const pieces=g.children.filter(o=>o.isMesh&&!o.isInstancedMesh&&!o.material.transparent&&
    (o.material.uniforms?.pigment||o.material.isMeshBasicMaterial)&&!o.material.blending?.isAdditive)
  if(pieces.length<2||pieces.some(o=>o.material.blending===T.AdditiveBlending))continue
  let p=[],n=[],c=[],f=[],idx=[]
  for(const o of pieces){
   o.updateMatrix()
   const m=o.matrix,rot=new T.Matrix3().setFromMatrix4(m),geo=o.geometry
   const {position,normal}=geo.attributes,base=p.length/3,col=o.material.uniforms?.pigment?.value||o.material.color
   for(let i=0;i<position.count;i++){
    p.push(...new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(m))
    n.push(...new T.Vector3().fromBufferAttribute(normal,i).applyMatrix3(rot))
    c.push(col.r,col.g,col.b);f.push(o.material.isMeshBasicMaterial?1:0)
   }
   for(let i=0;i<(geo.index?.count||position.count);i++)idx.push(base+(geo.index?geo.index.getX(i):i))
   g.remove(o);geo.dispose()
  }
  const geo=new T.BufferGeometry()
  for(let [key,data] of Object.entries({position:p,normal:n,color:c,glow:f}))geo.setAttribute(key,new T.Float32BufferAttribute(data,key==='glow'?1:3))
  geo.setIndex(idx);g.add(new T.Mesh(geo,mat))
 }
}
// Bake two light fields together on arrival. The river changes state by
// selecting the second layer. No readback, dispatch or scene scan per frame.
export function pools(lamps){
 const W=160,H=160,len=W*H,data=new Uint8Array(len*4)
 const texture=new T.DataTexture(data,W,H)
 texture.minFilter=texture.magFilter=T.LinearFilter;texture.needsUpdate=true
 const result={texture,path:'loading',lights:lamps.length}
 const src=new Float32Array(lamps.flat())
 function fallback(){
  for(let i=0;i<len;i++){
   let x=(i%W+.5)*.25-16,z=(Math.floor(i/W)+.5)*.25-21,a=0,b=0
   for(let [u,v,p,q] of lamps){let h=1+.52*((x-u)**2+(z-v)**2)
    a+=p/(h*h);b+=q/(h*h)}
   data[i*4]=Math.round(255*Math.min(1,a));data[i*4+1]=Math.round(255*Math.min(1,b))
  }
  result.path='CPU';texture.needsUpdate=true
 }
 async function bake(){
  if(!navigator.gpu)return fallback()
  const adapter=await navigator.gpu.requestAdapter()
  if(!adapter)return fallback()
  const device=await adapter.requestDevice()
  try{
   let shader=device.createShaderModule({code:`
    @group(0) @binding(0) var<storage,read> sources:array<vec4f>;
    @group(0) @binding(1) var<storage,read_write> field:array<u32>;
    @compute @workgroup_size(8,8)
    fn main(@builtin(global_invocation_id) id:vec3u){
      let p=(vec2f(id.xy)+.5)*.25-vec2f(16.,21.);
      var light=vec2f(0.);
      for(var i=0u;i<arrayLength(&sources);i++){
        let s=sources[i];let d=p-s.xy;let h=1.+.52*dot(d,d);
        light+=s.zw/(h*h);
      }
      field[id.y*160u+id.x]=pack4x8unorm(vec4f(light,0.,0.));
    }`})
   const pipe=await device.createComputePipelineAsync({layout:'auto',compute:{module:shader,entryPoint:'main'}})
   const buf=(size,usage)=>device.createBuffer({size,usage}),u=GPUBufferUsage
   const input=buf(src.byteLength,u.STORAGE|u.COPY_DST),out=buf(len*4,u.STORAGE|u.COPY_SRC),read=buf(len*4,u.MAP_READ|u.COPY_DST)
   device.queue.writeBuffer(input,0,src)
   const enc=device.createCommandEncoder(),pass=enc.beginComputePass()
   pass.setPipeline(pipe)
   pass.setBindGroup(0,device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[input,out].map((buffer,binding)=>({binding,resource:{buffer}}))}))
   pass.dispatchWorkgroups(W/8,H/8);pass.end()
   enc.copyBufferToBuffer(out,0,read,0,len*4)
   device.queue.submit([enc.finish()]);await read.mapAsync(GPUMapMode.READ)
   data.set(new Uint8Array(read.getMappedRange()));read.unmap()
   if(!data.some(Boolean))throw Error('empty field')
   texture.needsUpdate=true;result.path='WebGPU'
  }finally{device.destroy()}
 }
 result.ready=bake().catch(fallback)
 return result
}
