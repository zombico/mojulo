// Headless protocol checks. No WGSL compiler or graphics adapter is simulated.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,reciprocalWorld} from '../index.mjs'
import {checkpoint} from '../host.mjs'
import {createMaterials,createProjection,cpuFrame,packFrame} from './frame.mjs'
import {openGPU} from './webgpu.mjs'
import {materialize} from '../../research/rendering-24a/harbour.mjs'
import {perspective} from '../eyes.mjs'
const dir=mkdtempSync(join(tmpdir(),'native-view-'))
const materials=createMaterials(process.argv[2]?readFileSync(process.argv[2]):new Uint8Array(512*512*4))
const project=createProjection()
try{
  const w=createWorld(dir,reciprocalWorld()),before=checkpoint(dir)
  const frame=project(w.current,{angle:21,pitch:-12})
  assert.deepEqual(JSON.parse(JSON.stringify(frame)),frame)
  assert.throws(()=>packFrame({...frame,version:'unknown'}))
  assert.throws(()=>createMaterials(new Uint8Array(4)))
  const invalid=structuredClone(frame)
  invalid.packet.faces[0].corners[0][0]=Infinity
  assert.throws(()=>packFrame(invalid))
  const {vertices,camera}=packFrame(frame)
  assert.equal(vertices.length,frame.packet.faces.length*54)
  assert.ok(vertices.every(Number.isFinite))
  assert.equal(camera.byteLength,64)
  const ref=perspective(materialize(frame.packet,materials.field,materials.rill))
  assert.deepEqual(cpuFrame(frame,materials),ref)
  // A point one metre down the view axis must land at screen centre.
  const {lookAt,cameraPosition}=frame.packet.cameras[0].worldFraming
  for(const i of [4,8,12]){
    const dot=lookAt.reduce((s,x,j)=>s+(x-cameraPosition[j])*camera[i+j],0)
    assert.ok(Math.abs(dot-Number(i===12))<1e-6)
  }
  assert.deepEqual(checkpoint(dir),before)
  await assert.rejects(openGPU({},materials,null,{requestAdapter:async()=>null}),/adapter/)

  // Record actual adapter calls, including resource ownership and padded BGRA readback.
  Object.assign(globalThis,{GPUBufferUsage:{COPY_DST:1,UNIFORM:2,VERTEX:4,MAP_READ:8},
    GPUTextureUsage:{COPY_DST:1,TEXTURE_BINDING:2,RENDER_ATTACHMENT:4,COPY_SRC:8},GPUMapMode:{READ:1}})
  const log=[],lost=Promise.withResolvers()
  const resource=()=>({createView:()=>({}),destroy(){}})
  const device={lost:lost.promise,pushErrorScope(){},popErrorScope:async()=>null,
    createTexture:resource,createBuffer({size}){
      const data=new Uint8Array(size)
      return {data,destroy(){},mapAsync:async()=>{},getMappedRange:()=>data.buffer}
    },
    createShaderModule({code}){assert.match(code,/fragmentMain/);return {}},
    async createRenderPipelineAsync(spec){
      assert.equal(spec.depthStencil.depthCompare,'less')
      assert.equal(spec.vertex.buffers[0].arrayStride,36)
      return {getBindGroupLayout:()=>({})}
    },
    createBindGroup:()=>({}),
    createCommandEncoder:()=>({
      beginRenderPass:()=>({setPipeline(){},setBindGroup(){},setVertexBuffer(){},draw:n=>log.push(n),end(){}}),
      copyTextureToBuffer(_,target){
        assert.equal(target.bytesPerRow,4864)
        target.buffer.data.set([3,2,1,255],target.bytesPerRow)
      },
      finish:()=>({})
    }),
    queue:{writeTexture:(_,b)=>log.push(b.byteLength),writeBuffer(){},submit:()=>log.push('submit')},
    destroy:()=>log.push('destroy')}
  const gpu={requestAdapter:async()=>({requestDevice:async()=>device}),getPreferredCanvasFormat:()=> 'bgra8unorm'}
  const canvas={getContext:()=>({configure(){},unconfigure(){},getCurrentTexture:resource})}
  const renderer=await openGPU(canvas,materials,()=>log.push('lost'),gpu)
  const read=await renderer.draw(frame,true)
  assert.deepEqual([...read.rgb.slice(3602,3605)],[1,2,3])
  await renderer.draw(project(w.current,{pitch:15}))
  const count=vertices.length/9
  assert.deepEqual(log,[1048576,786432,count,'submit',count,'submit'])
  lost.resolve({message:'test loss'})
  await lost.promise
  assert.deepEqual(log.slice(-2),['destroy','lost'])
  await assert.rejects(renderer.draw(frame),/closed/)
  assert.deepEqual(checkpoint(dir),before)
  console.log('PASS frame serialization, CPU reference, camera, command recording, readback and loss')
}finally{rmSync(dir,{recursive:true,force:true})}
