// Opt-in compute for trusted WGSL with two storage bindings (input, output).
// The caller owns the device. No world state or publication handles enter WGSL.
export async function createBatch(device, code) {
  const module = device.createShaderModule({code})
  const pipeline = await device.createComputePipelineAsync({
    layout:'auto',compute:{module,entryPoint:'main'}
  })
  return async function batch(input, words, x, y=1) {
    const {maxStorageBufferBindingSize,maxBufferSize,maxComputeWorkgroupsPerDimension} = device.limits
    const limit = Math.min(maxStorageBufferBindingSize,maxBufferSize)
    if (!(input instanceof Uint32Array) || !input.length || input.byteLength>limit ||
        !Number.isSafeInteger(words) || words<=0 || words*4>limit ||
        ![x,y].every(n=>Number.isSafeInteger(n) && n>0 && n<=maxComputeWorkgroupsPerDimension))
      throw Error('BATCH_LIMIT')
    const buffers=[]
    function buffer(size,usage) {
      const b=device.createBuffer({size,usage})
      buffers.push(b)
      return b
    }
    try {
      const src=buffer(input.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST)
      const dst=buffer(words*4,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC)
      const back=buffer(words*4,GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST)
      device.queue.writeBuffer(src,0,input)
      const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
        entries:[src,dst].map((buffer,binding)=>({binding,resource:{buffer}}))})
      const encoder=device.createCommandEncoder()
      const pass=encoder.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0,group)
      pass.dispatchWorkgroups(x,y)
      pass.end()
      encoder.copyBufferToBuffer(dst,0,back,0,words*4)
      device.queue.submit([encoder.finish()])
      await back.mapAsync(GPUMapMode.READ)
      const data=new Uint32Array(back.getMappedRange().slice(0))
      back.unmap()
      return data
    } finally {
      for (const b of buffers) b.destroy()
    }
  }
}
