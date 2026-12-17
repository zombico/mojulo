export async function waterMap(count){
  const adapter=await navigator.gpu?.requestAdapter();
  if(!adapter)throw Error('Open in a browser with WebGPU enabled.');
  const device=await adapter.requestDevice(),canvas=document.querySelector('canvas');
  const ctx=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({device,format});
  const module=device.createShaderModule({code:document.getElementById('wgsl').textContent});
  const pipeline=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vert'},fragment:{module,entryPoint:'frag',targets:[{format}]}});
  const grid=new Float32Array(count*4);
  const buffers=[grid.byteLength,16].map((size,i)=>device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|(i?GPUBufferUsage.UNIFORM:GPUBufferUsage.STORAGE)}));
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:buffers.map((buffer,binding)=>({binding,resource:{buffer}}))});
  function paint(time,stone){
    device.queue.writeBuffer(buffers[0],0,grid);
    device.queue.writeBuffer(buffers[1],0,new Float32Array([canvas.width,canvas.height,time,stone]));
    const enc=device.createCommandEncoder();
    const pass=enc.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store'}]});
    pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.draw(3);pass.end();device.queue.submit([enc.finish()]);
  }
  return {grid,paint,canvas};
}
