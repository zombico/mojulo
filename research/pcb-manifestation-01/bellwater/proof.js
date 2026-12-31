const cases=[
 ['Shift toward the bell',{shift:1},2,0],
 ['Extinguish',{mute:true},2,0],
 ['Move while dark',{shift:-1},4,1],
 ['Restore flame',{mute:false},0,0],
 ['Return home',{shift:0},2,0],
 ['New span',{span:16},0,0],
 ['Long bridge edit',{shift:-1},1,0]
];
function equal(a,b){if(a.byteLength!==b.byteLength)return false;
 const x=new Uint32Array(a.buffer,a.byteOffset,a.byteLength/4),y=new Uint32Array(b.buffer,b.byteOffset,b.byteLength/4);
 for(let j=0;j<x.length;j++)if(x[j]!==y[j])return false;return true
}
async function verifyGPU(w){
 const enc=D.createCommandEncoder(),jobs=[];
 for(const [k,v] of [['buf','vertices'],['g','field'],['l','lamp']]){
  const src=w[v],dst=D.createBuffer({size:src.byteLength,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
  enc.copyBufferToBuffer(w[k],0,dst,0,src.byteLength);jobs.push({dst,src,k})
 }
 Q.submit([enc.finish()]);const res={};
 for(const {dst,src,k} of jobs){
  await dst.mapAsync(GPUMapMode.READ);res[k]=equal(new Uint32Array(dst.getMappedRange()),src);dst.unmap();dst.destroy();
 }
 return res
}
async function capture(){
 const buf=D.createBuffer({size:canvas.width*canvas.height*4,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
 render(buf);await buf.mapAsync(GPUMapMode.READ);const a=new Uint32Array(buf.getMappedRange()).slice();buf.unmap();buf.destroy();return a
}
function diff(a,b){let d=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])d++;return d}
async function proof(width=320){
 await init();resize(width);install({...manifest(homeSpan),mute:false});await Q.onSubmittedWorkDone();
 const snap=await capture();console.log('opening',new Set(snap).size);
 const samples=[];let before=snap;
 for(const [name,event,cam,mode] of cases){
  state.view=cam;state.mode=mode;
  const s=commit(bifrost(world,event)),w=world;
  const gpu=await verifyGPU(w);const a=await capture();
  const reference=manifest(w.plan.span,w.shift);reference.mute=w.mute;
  const bits=['vertices','lamp','field'].map(k=>equal(w[k],reference[k]));
  install(reference);const b=await capture();
  const out={name,mode:s.mode,gpu,bits,diff:diff(a,b),changed:diff(before,a),vsOpening:diff(snap,a),bytes:s.bytes,cells:s.cells,triangles:s.triangles};
  console.log(JSON.stringify(out));samples.push(out);before=a;
  useWorld(w);release(reference)
 }
 return samples
}
window.test=proof().catch(e=>{fail(e);throw e})
