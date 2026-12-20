import {test,vi} from 'vitest'
import assert from 'node:assert/strict'
import {createBatch} from './compute.js'

function mock(fail) {
  const buffers=[]
  const pass={setPipeline(){},setBindGroup(){},dispatchWorkgroups(){},end(){}}
  const device={
    limits:{maxBufferSize:64,maxStorageBufferBindingSize:32,maxComputeWorkgroupsPerDimension:2},
    createShaderModule(){},
    createComputePipelineAsync(){return {getBindGroupLayout(){}}},
    createBuffer() {
      const buffer={
        destroy(){this.dead=true},
        async mapAsync(){if(fail)throw Error('map failed')},
        getMappedRange(){return new Uint32Array([42]).buffer},
        unmap(){}
      }
      buffers.push(buffer)
      return buffer
    },
    createBindGroup(){},
    createCommandEncoder(){return {beginComputePass:()=>pass,copyBufferToBuffer(){},finish(){}}},
    queue:{writeBuffer(){},submit(){}}
  }
  return {device,buffers}
}

test('invalid input, dimensions and device limits reject before allocating',async()=>{
  const {device,buffers}=mock()
  const batch=await createBatch(device,'')
  const input=new Uint32Array(1)
  for(const args of [[[],1,1],[input,9,1],[input,1,0],[input,1,1,3],[new Uint32Array(9),1,1]])
    await assert.rejects(batch(...args),/BATCH_LIMIT/)
  assert.equal(buffers.length,0)
})

test('readback survives cleanup and mapping failure releases buffers',async()=>{
  vi.stubGlobal('GPUBufferUsage',{STORAGE:1,COPY_DST:2,COPY_SRC:4,MAP_READ:8})
  vi.stubGlobal('GPUMapMode',{READ:1})
  try {
    for(const fail of [true,false]) {
      const {device,buffers}=mock(fail)
      const batch=await createBatch(device,'')
      const run=batch(new Uint32Array([0]),1,1)
      if(fail) await assert.rejects(run,/map failed/)
      else assert.deepEqual(await run,new Uint32Array([42]))
      assert.equal(buffers.length,3)
      assert(buffers.every(b=>b.dead))
    }
  } finally { vi.unstubAllGlobals() }
})
