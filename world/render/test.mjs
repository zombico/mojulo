// Headless protocol checks. No WGSL compiler or graphics adapter is simulated.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorld,shrineWorld,reciprocalWorld} from '../index.mjs'
import {checkpoint} from '../host.mjs'
import {createMaterials,createProjection,cpuFrame,packFrame} from './frame.mjs'
import {runAdaptive,shadowMaintenance,createShadowKnowledge,calibrateShadows,shadowProfile,shadowVerdict,harbourTrace} from './crossover.mjs'
import {retainedCPU} from './frame.mjs'
import {reservationPolicy,demandPool} from './resident-merit.mjs'
import {surfaceWork} from './manifestation.mjs'
import {openGPU,previewGPU} from './webgpu.mjs'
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
  Object.assign(globalThis,{GPUBufferUsage:{COPY_DST:1,UNIFORM:2,VERTEX:4,MAP_READ:8,INDEX:16,STORAGE:32,COPY_SRC:64,QUERY_RESOLVE:128},
    GPUTextureUsage:{COPY_DST:1,TEXTURE_BINDING:2,RENDER_ATTACHMENT:4,COPY_SRC:8},GPUMapMode:{READ:1}})
  const writes=[],log=[],lost=Promise.withResolvers()
  const passes=[],copies=[]
  let shadowBuffer
  function verifyRows(frame){
    const data=new Float32Array(shadowBuffer.data.buffer)
    for(const [i,f] of frame.packet.faces.entries()){
      const shadows=f.shadows??[]
      let p=data[5*i]
      assert.equal(data[5*i+1],shadows.length)
      if(shadows.length)assert.deepEqual(data.slice(i*5+2,i*5+5),
        Float32Array.from([1,3,5],j=>parseInt(f.ambient.slice(j,j+2),16)/255))
      for(const s of shadows){
        const record=new Float32Array([...s.bounds,s.edges.length,...s.edges])
        assert.deepEqual(data.slice(p,p+record.length),record)
        p+=record.length
      }
    }
  }
  let failure
  const resource=opts=>({opts,createView(){return this},destroy(){this.dead=true}})
  const dispatches=[],attachments=[],lists=[]
  let listBinding
  let countOverride
  let simulated=[1900,0,0,210000]
  const device={lost:lost.promise,pushErrorScope(){},popErrorScope:async()=>{
    const result=failure;failure=null;return result
  },
    createTexture(opts){
      const t={...resource(opts),width:opts.size[0],height:opts.size[1]}
      if(['r32uint','rgba32uint'].includes(opts.format))attachments.push(t)
      return t
    },createBuffer({size}){
      const data=new Uint8Array(size)
      return {data,size,unmap(){},destroy(){this.dead=true},mapAsync:async()=>{},getMappedRange:()=>data.buffer}
    },
    createShaderModule({code}){assert.match(code,/@fragment|@compute/);return {}},
    createComputePipeline({compute}){return {getBindGroupLayout:()=>({}),name:compute.entryPoint}},
    createRenderPipeline(spec){assert.ok(['demand','captureSurface','resolveSurface','resolvePacked','pendingFragment'].includes(spec.fragment.entryPoint));return {getBindGroupLayout:()=>({}),test:spec.fragment.entryPoint}},
    createQuerySet:resource,
    async createRenderPipelineAsync(spec){
      if(spec.vertex.buffers){
        assert.equal(spec.depthStencil.depthCompare,'less')
        assert.equal(spec.vertex.buffers[0].arrayStride,36)
      }else assert.equal(spec.depthStencil.depthCompare,'always')
      return {getBindGroupLayout:()=>({}),test:spec.depthStencil.depthCompare}
    },
    createBindGroup:({entries})=>{
      const list=entries.find(e=>e.binding===10)?.resource
      if(list){
        assert.ok(!list.buffer.dead&&list.size<=list.buffer.size)
        listBinding=list
        lists.push(list.buffer)
      }
      if(entries.length===7&&entries[3].binding===3)shadowBuffer=entries[3].resource.buffer
      return {}
    },
    createCommandEncoder:()=>({
      clearBuffer(buffer,offset=0,length=buffer.data.length-offset){
        assert.ok(offset+length<=buffer.data.length)
        buffer.data.fill(0,offset,offset+length)
      },
      beginComputePass(){
        let name
        return {setPipeline(p){name=p.name},setBindGroup(){},end(){},
          dispatchWorkgroups(x,y){dispatches.push([name,x,y])}}
      },
      resolveQuerySet(_,a,n,dst){
        new BigUint64Array(dst.data.buffer).set(n===2?[100n,1000100n]:[1n,3n,10n,24n,26n,41n])
      },
      copyBufferToBuffer(src,offset,dst,start,size){
        // Inject device totals only. This protocol fixture never executes WGSL.
        if(start===24&&size===4){
          assert.equal(src,listBinding.buffer)
          assert.equal(new Uint32Array(src.data.buffer)[0],0)
          new Uint32Array(src.data.buffer)[0]=simulated[3]
          new Uint32Array(dst.data.buffer)[6]=countOverride??simulated[3]
        }
        else if(size===16&&dst.size!==16)new Uint32Array(dst.data.buffer).set(simulated)
        else dst.data.set(src.data.subarray(offset,offset+size),start)
      },
      beginRenderPass(spec){
        for(const a of spec.colorAttachments){
          if(attachments.includes(a.view)){
            assert.equal(a.loadOp,'clear')
            assert.ok(!a.view.dead)
          }
        }
        const record={spec,draws:[]}
        passes.push(record)
        let pipeline
        return {setPipeline(p){pipeline=p},setBindGroup(){},setVertexBuffer(){},
          setIndexBuffer(buffer,format){
            assert.equal(format,'uint16')
            record.index=new Uint16Array(buffer.data.buffer)
          },
          drawIndexed(n){
            record.draws.push([pipeline.test,'indexed',n])
            record.indices=record.index.slice(0,n)
          },
          setScissorRect(...args){record.rect=args},
          draw(n,instances=1,first=0){
            assert.equal(instances,1)
            record.draws.push([pipeline.test,first,n])
          },end(){}}
      },
      copyTextureToTexture(src,dst,size){
        assert.ok(passes.slice(-2).some(p=>src.texture===p.spec.colorAttachments[0].view))
        assert.notEqual(src.texture,dst.texture)
        copies.push(size)
      },
      copyTextureToBuffer(src,target){
        assert.ok(passes.slice(-2).some(p=>src.texture===p.spec.colorAttachments[0].view))
        assert.equal(target.bytesPerRow,4864)
        target.buffer.data.set([3,2,1,255],target.bytesPerRow)
      },
      finish:()=>({})
    }),
    queue:{writeTexture:(_,b)=>log.push(b.byteLength),writeBuffer(buffer,offset,values){
      buffer.data.set(new Uint8Array(values.buffer,values.byteOffset,values.byteLength),offset)
      writes.push({buffer,offset,length:values.byteLength})
    },submit:()=>log.push('submit'),onSubmittedWorkDone:async()=>{}},
    destroy:()=>log.push('destroy')}
  const gpu={requestAdapter:async()=>({requestDevice:async()=>device}),getPreferredCanvasFormat:()=> 'bgra8unorm'}
  const canvas={getContext:()=>({configure(){},unconfigure(){},getCurrentTexture:resource})}
  const renderer=await openGPU(canvas,materials,()=>log.push('lost'),gpu)
  const read=await renderer.draw(frame,true)
  assert.deepEqual([...read.rgb.slice(3602,3605)],[1,2,3])
  assert.equal(read.stats.observationClearBytes,5242880+read.stats.shadowMerit.bytes)
  assert.ok(read.stats.shadowMerit.bytes<16777216)
  assert.equal(read.stats.setupBytes,1048576+786432)
  const turned=await renderer.draw(project(w.current,{pitch:15}))
  assert.equal(turned.observationClearBytes,0)
  assert.deepEqual([turned.cameraBytes,turned.vertexBytes,turned.mode],[64,0,'full'])
  assert.deepEqual(log,[1048576,786432,'submit','submit'])
  assert.deepEqual(passes[0].draws,[['less',0,vertices.length/9]])

  // Replay only recorded scene ranges inside the recorded scissor against
  // the old CPU image. This independently checks occlusion and draw ordering.
  function replay(first,next,t){
    const {spec,rect,draws}=passes.at(-1)
    assert.equal(spec.colorAttachments[0].loadOp,'load')
    assert.equal(spec.depthStencilAttachment.depthLoadOp,'load')
    assert.equal(spec.depthStencilAttachment.depthStoreOp,'store')
    assert.equal(spec.colorAttachments[0].view,passes.at(-2).spec.colorAttachments[0].view)
    assert.deepEqual(draws[0],['always',0,3])
    assert.equal(t.drawCalls,draws.length)
    const selected=[]
    for(const [test,start,n] of draws.slice(1)){
      assert.equal(test,'less')
      if(start==='indexed'){
        const {indices}=passes.at(-1)
        for(let i=0;i<n;i+=6){
          assert.equal(indices[i]%6,0)
          for(let j=0;j<6;j++)assert.equal(indices[i+j],indices[i]+j)
          selected.push(next.packet.faces[indices[i]/6])
        }
      }else selected.push(...next.packet.faces.slice(start/6,(start+n)/6))
    }
    assert.equal(selected.length,t.submitted)
    const mask=new Uint8Array(744000),[x,y,w,h]=rect
    assert.deepEqual(t.scissor,[x,y,x+w,y+h])
    assert.equal(w*h,t.redraw)
    assert.equal(t.redraw+t.reuse,744000)
    for(let row=y;row<y+h;row++)mask.fill(1,row*1200+x,row*1200+x+w)
    const image=perspective(materialize({...next.packet,faces:selected},materials.field,materials.rill),
      {rgb:cpuFrame(first,materials).rgb,mask})
    assert.ok(Buffer.from(image.rgb).equals(cpuFrame(next,materials).rgb),'selective replay diverged')
  }
  const seed=shrineWorld()
  seed.shrine.cargo='unloading'
  const q=createWorld(join(dir,'generated'),seed)
  q.act({op:'move',x:0,y:-1})
  q.act({op:'reach',block:4})
  const fixed={angle:0,pitch:-24},p=createProjection()
  const first=p(q.current,fixed),grip=p(q.current,{pitch:-28})
  const baseline=checkpoint(join(dir,'generated'))
  const control=await renderer.draw(first)
  const warm=await renderer.draw(first)
  assert.deepEqual([warm.packed,warm.submitted,warm.submissions,warm.presentBytes],[0,0,0,0])
  assert.equal(copies.length,3)
  assert.equal(control.faces,340)
  assert.deepEqual(checkpoint(join(dir,'generated')),baseline)
  writes.length=0
  q.act({op:'slide',block:4,direction:'east'})
  const next=p(q.current,fixed),released=p(q.current,{pitch:-28})
  const slide=await renderer.draw(next)
  assert.deepEqual([slide.mode,slide.packed,slide.vertexBytes,slide.cameraBytes],['repair',5,1080,0])
  assert.ok(slide.reuse>0&&slide.submitted<slide.faces)
  assert.equal(slide.drawCalls,2)
  assert.equal(warm.shadowBytes,0)
  assert.ok(slide.shadowBytes>0&&slide.shadowBytes<control.shadowBytes)
  assert.equal(writes.slice(2).reduce((n,w)=>n+w.length,0),slide.shadowBytes)
  assert.equal(writes[1].length,slide.indexBytes)
  assert.equal(slide.indexBytes,slide.submitted*12)
  assert.equal(writes[0].offset,3*1080)
  const expected=new Uint8Array(packFrame(next).vertices.buffer)
  assert.deepEqual(writes[0].buffer.data.slice(0,expected.length),expected)
  assert.ok(slide.observationClearBytes>0&&slide.observationClearBytes<slide.observationCapacity)
  verifyRows(next)
  replay(first,next,slide)
  const grab=await renderer.draw(next,true)
  assert.equal(grab.stats.drawCalls,0)
  assert.equal(grab.stats.readbackBytes,4864*620)
  assert.equal(copies.length,4)
  await renderer.draw(grip)
  const player=await renderer.draw(released)
  verifyRows(released)
  replay(grip,released,player)
  assert.equal(player.indexBytes,0) // identical visible list survived the intervening turn
  assert.deepEqual(previewGPU(grip,released),{submitted:player.submitted,faces:player.faces,redraw:player.redraw,reuse:player.reuse})
  for(const [label,t] of Object.entries({control,warm,slide,player}))console.log(label,JSON.stringify({...t,parts:undefined}))
  materials.work=surfaceWork('combined',16)
  const costly=await renderer.draw(released)
  assert.deepEqual([costly.mode,costly.cameraBytes,costly.textureBytes],['full',64,0])
  assert.equal(costly.observationClearBytes,costly.observationCapacity)
  assert.equal(costly.integralBytes,2097152)
  await assert.rejects(renderer.draw(released,false,{gas:512,probe:true}),/share surface cache/)
  assert.equal((await renderer.draw(released)).mode,'skip')
  delete materials.work
  assert.equal((await renderer.draw(released)).mode,'full')
  materials.field[0]^=1
  const texture=await renderer.draw(released)
  assert.equal(texture.observationClearBytes,texture.observationCapacity-texture.integralBytes)
  assert.deepEqual([texture.mode,texture.textureBytes,texture.packed],['full',1048576,0])
  renderer.invalidate()
  assert.equal((await renderer.draw(released)).mode,'full')
  const changed=structuredClone(released)
  changed.packet.bg='#00ff33'
  assert.equal((await renderer.draw(changed)).reason,'background')
  changed.packet.faces.reverse()
  assert.equal((await renderer.draw(changed)).reason,'topology')
  changed.packet.viewBox.width=600
  const resized=await renderer.draw(changed)
  assert.equal(resized.reason,'resize')
  assert.equal(resized.targetBytes,600*620*8)
  assert.ok(passes.at(-2).spec.colorAttachments[0].view.dead)
  failure={message:'simulated validation failure'}
  await assert.rejects(renderer.draw(next),/simulated/)
  const retry=await renderer.draw(next)
  assert.equal(retry.packed,next.packet.faces.length)
  assert.equal(retry.textureBytes,1048576+786432)
  const [back,again]=await Promise.all([renderer.draw(first),renderer.draw(next)])
  assert.equal(back.mode,'repair')
  replay(first,next,again)

  const saved=checkpoint(join(dir,'generated'))
  // A detached offscreen quad changes its bytes without invalidating pixels.
  const distant=structuredClone(next)
  const face=distant.packet.faces[0]
  face.corners=[[80,9,1],[81,9,1],[81,9,0],[80,9,0]]
  await renderer.draw(distant)
  face.fill='#ef9022'
  const hidden=await renderer.draw(distant)
  assert.equal(hidden.reason,'offscreen')
  assert.equal(hidden.submissions,0)
  assert.equal(hidden.vertexBytes,216)
  face.corners[0]=distant.packet.cameras[0].worldFraming.cameraPosition
  const clipped=await renderer.draw(distant)
  assert.equal(clipped.mode,'full')
  assert.equal(clipped.reason,'near plane')
  const empty=structuredClone(distant)
  empty.packet.faces=[]
  const cleared=await renderer.draw(empty)
  assert.equal(cleared.mode,'full')
  assert.equal(cleared.drawCalls,0)
  assert.equal((await renderer.draw(next)).packed,340)
  assert.deepEqual(checkpoint(join(dir,'generated')),saved)
  const heldGas=await renderer.draw(next,false,{gas:0})
  assert.equal(heldGas.merit.spent,0)
  assert.ok(heldGas.merit.deferred>0)
  assert.equal(heldGas.meritBytes,16+16*340)
  assert.deepEqual(dispatches.map(d=>d[0]),['gather','histogram','allocate'])
  assert.equal(heldGas.meritReadBytes,20)
  assert.equal(heldGas.collection,'resolve')
  assert.equal(heldGas.submissions,1)
  assert.equal(heldGas.pendingBytes,heldGas.resolveCapacity*24+4)
  assert.equal(heldGas.pendingPeakBytes,heldGas.pendingBytes+heldGas.resolveVisits*16)
  const relinquish=await renderer.draw(next,false,{gas:0,idleBudget:0})
  assert.equal(relinquish.shadowMerit.action,'release')
  assert.equal(relinquish.shadowMerit.bytes,0)
  assert.equal(relinquish.pool.idleBytes,0)
  assert.equal(relinquish.pendingBytes,heldGas.pendingBytes)
  assert.equal(relinquish.submissions,0)
  simulated=[1900,128,0,104000]
  const funded=await renderer.draw(next,false,{gas:128})
  assert.equal(funded.merit.spent,128)
  assert.equal(funded.meritBytes,16)
  assert.equal(funded.visibilityFaces,0)
  assert.equal(funded.meritDispatches,3)
  assert.equal(funded.resolveVisits,210000)
  assert.equal(funded.pendingBytes,104000*24+4)
  assert.equal(dispatches.at(-1)[0],'compact')
  assert.equal(passes.at(-1).spec.colorAttachments[0].loadOp,'load')
  simulated=[1900,1772,128,0]
  const finish=await renderer.draw(next,false,{gas:100000})
  assert.equal(finish.merit.deferred,0)
  assert.equal(finish.merit.spent,heldGas.merit.deferred-128)
  assert.equal((await renderer.draw(next,false,{gas:1})).submissions,0)
  simulated=[1700,0,620,33000]
  const shifted=await renderer.draw(released,false,{gas:0})
  assert.equal(shifted.meritBytes,16)
  assert.equal(shifted.visibilityFaces,340)
  assert.equal(shifted.prepasses,0)
  assert.equal(shifted.geometryPasses,1)
  assert.equal(passes.at(-2).draws[0][0],'captureSurface')
  assert.equal(passes.at(-2).spec.colorAttachments.length,2)
  assert.equal(passes.at(-1).draws[0][0],'resolvePacked')
  assert.equal(shifted.reservation.previous,210000)
  const trained=await renderer.draw(next,false,{gas:0})
  assert.ok(trained.resolveCapacity<shifted.resolveCapacity)
  assert.equal(trained.submissions,1)
  simulated=[1700,0,620,trained.resolveCapacity+1]
  const surprise=await renderer.draw(released,false,{gas:0})
  assert.ok(surprise.resolveCapacity<surprise.reservation.cap)
  assert.equal(surprise.collection,'overflow')
  assert.equal(surprise.pendingBytes,surprise.resolveVisits*16)
  assert.equal(surprise.submissions,1)
  simulated=[1700,0,620,33000]
  const recovery=await renderer.draw(next,false,{gas:0})
  assert.equal(recovery.reservation.reason,'overflow recovery')
  assert.equal(recovery.resolveCapacity,recovery.reservation.cap)
  const fixedDraw=await renderer.draw(next,false,{gas:0,adaptiveStorage:false})
  assert.equal(fixedDraw.reservation.reason,'fixed')
  assert.equal(fixedDraw.resolveCapacity,shifted.reservation.cap)
  assert.equal(fixedDraw.submissions,1)
  const qBaseline=await renderer.draw(released,false,{gas:0,packResolve:false})
  assert.equal(qBaseline.collection,'collect')
  assert.equal(qBaseline.submissions,2)
  assert.equal(qBaseline.pendingBytes,33000*24+4)
  assert.equal(passes.at(-1).draws[0][0],'resolveSurface')
  simulated=[1700,0,620,fixedDraw.resolveCapacity+1]
  const overflow=await renderer.draw(released,false,{gas:0})
  assert.equal(overflow.collection,'overflow')
  assert.equal(overflow.pendingBytes,overflow.resolveVisits*16)
  assert.equal(overflow.submissions,1)
  simulated=[1700,500,620,1000]
  const smaller=await renderer.draw(released,false,{gas:500})
  assert.equal(smaller.collection,'dense')
  assert.equal(smaller.pendingBytes,overflow.pendingBytes)
  assert.equal(smaller.submissions,1)
  simulated=[1700,580,1120,0]
  const settled=await renderer.draw(released,false,{gas:1080})
  assert.equal(settled.pendingBytes,0)
  assert.equal(settled.resolveVisits,overflow.resolveVisits)
  assert.equal(settled.geometryPasses,0)
  simulated=[1700,0,620,fixedDraw.resolveCapacity]
  const exact=await renderer.draw(next,false,{gas:0})
  assert.equal(exact.collection,'resolve')
  assert.equal(exact.reservation.reason,'overflow recovery')
  assert.equal(exact.pendingBytes,24*fixedDraw.resolveCapacity+4)
  countOverride=1
  await assert.rejects(renderer.draw(released,false,{gas:0}),/Resolve count/)
  countOverride=undefined
  assert.equal((await renderer.draw(next,false,{gas:'auto'})).control.policy,'bypass')
  materials.work=surfaceWork('combined',64)
  simulated=[900,512,0,200000]
  const missing=await renderer.draw(next,false,{gas:'adaptive'})
  assert.equal(missing.control.policy,'misses')
  assert.equal(missing.merit.cacheAware,true)
  assert.equal(missing.meritReadBytes,28)
  simulated=[47,47,0,0]
  const updated=await renderer.draw(next,false,{gas:512})
  assert.equal(updated.visibilityFaces,0)
  assert.equal(updated.geometryPasses,0)
  assert.equal(updated.prepasses,0)
  assert.equal(updated.pendingBytes,0)
  assert.equal(updated.resolveVisits,200000)
  assert.deepEqual(passes.at(-1).draws[0],['pendingFragment',0,200000])
  assert.equal(dispatches.at(-3)[0],'gatherPending')
  assert.equal(updated.meritDispatches,3)
  assert.equal(updated.merit.deferred,0)
  // Feed measured CPU totals to the command fixture. This measures buffer
  // allocations and queue submissions only, never GPU time or shader output.
  const trace=harbourTrace(0),policy=reservationPolicy()
  const cameras=trace.map(f=>f.packet.cameras[0].worldFraming)
  const predict=(camera,gas=512)=>policy.predict(744000,134217728,camera,gas)
  policy.observe(744000,cameras[0],512,33000,248000)
  assert.ok(predict(cameras[2]).slots>predict(cameras[0]).slots)
  assert.ok(predict(cameras[0],256).slots>predict(cameras[0]).slots)
  assert.equal(predict({...cameras[0],horizontalFov:75}).reason,'camera cut')
  assert.equal(policy.predict(744000,24004,cameras[0],512).slots,1000)
  policy.reset()
  assert.equal(predict(cameras[0]).reason,'cold')
  const sequence=[0,1,2,3,2,1,0,1,2,3]
  const cpu=retainedCPU()
  const reference=createMaterials(process.argv[2]?readFileSync(process.argv[2]):new Uint8Array(512*512*4))
  reference.work=materials.work
  const demand=sequence.map(i=>cpu.draw(trace[i],reference,{gas:512}).merit)
  const retained=retainedCPU()
  for(const frame of trace){
    const cached=retained.draw(frame,reference)
    const direct=cpuFrame(frame,reference)
    assert.ok(Buffer.from(cached.rgb).equals(direct.rgb))
  }
  async function reservationReplay(adaptiveStorage,pooling=false,residency=false,mib=32,unified=false){
    const firstTexture=attachments.length,firstList=lists.length
    renderer.invalidate()
    const rows=[]
    for(const [index,i] of sequence.entries()){
      const m=demand[index]
      simulated=[m.spent+m.retained+m.deferred,m.spent,m.retained,m.deferredSamples]
      const idleBudget=(Array.isArray(mib)?mib[index]:mib)*1048576
      const row=await renderer.draw(trace[i],false,{gas:512,adaptiveStorage,pooling,residency,idleBudget,unified})
      assert.ok(row.pool.idleBytes<=idleBudget)
      if(unified)assert.ok(row.pool.idleBytes+row.shadowMerit.bytes<=idleBudget)
      else assert.equal(row.shadowMerit.bytes,16777216)
      assert.equal(row.pool.adaptive,residency)
      assert.equal(row.submissions,1)
      assert.equal(listBinding.size,4+24*row.resolveCapacity)
      assert.equal(row.pool.enabled,pooling)
      assert.ok(row.pool.idleBytes<=32*1024*1024)
      assert.equal(row.pool.created+row.pool.reused,3)
      assert.equal(row.merit.spent,m.spent)
      assert.equal(row.merit.deferredSamples,m.deferredSamples)
      assert.ok(row.resolveCapacity<=row.reservation.cap)
      assert.equal(row.collection,m.deferredSamples>row.resolveCapacity?'overflow':'resolve')
      rows.push({view:['hold','slide','step','turn'][i],spent:m.spent,demand:m.deferredSamples,
        ...row.reservation,shadow:row.shadowMerit,pool:row.pool,collection:row.collection,bytes:row.pendingBytes,peak:row.pendingPeakBytes,submissions:row.submissions})
    }
    const unique=new Set(lists.slice(firstList)).size
    if(mib===32)assert.equal(attachments.length-firstTexture,pooling?2:2*sequence.length)
    assert.equal(rows.reduce((n,r)=>n+r.pool.created,0),attachments.length-firstTexture+unique)
    return rows
  }
  const base=await reservationReplay(false),learned=await reservationReplay(true)
  const trials=[]
  for(const budget of [0,4,8,12,16,32,[32,32,16,12,8,0,4,8,16,32]]){
    const fifo=await reservationReplay(true,true,false,budget)
    const adaptive=await reservationReplay(true,true,true,budget)
    trials.push({budget,fifo,adaptive})
  }
  assert.equal(learned[0].reason,'cold')
  assert.ok(learned.some((r,i)=>r.bytes<base[i].bytes))
  const logical=rows=>rows.map(({pool,shadow,...row})=>row)
  const ledger=[]
  for(const mib of [0,1,2,4,8,12,16,20,24,28,32,[32,16,0,1,4,8,12,16,24,32]]){
    const current=await reservationReplay(true,true,true,mib,true)
    assert.deepEqual(logical(current),logical(learned))
    const control=typeof mib==='number'?trials.find(t=>t.budget===mib-16)?.adaptive:undefined
    ledger.push({mib,current,control})
  }
  assert.ok(ledger[0].current.every(r=>r.shadow.action==='recompute'))
  assert.ok(ledger.at(-1).current.some(r=>r.shadow.action==='retain'))
  assert.ok(ledger.at(-1).current.slice(4).some(r=>r.shadow.action==='build'))
  console.log('UNIFIED '+JSON.stringify(ledger))
  assert.ok(ledger.some(t=>t.current.some(r=>!r.shadow.keep&&r.shadow.displaced>0)))
  const pooled=await reservationReplay(true,true)
  assert.deepEqual(logical(pooled),logical(learned))
  assert.ok(pooled.some(r=>r.pool.reused===3))
  assert.equal(pooled[0].pool.reused,0)
  for(const {fifo,adaptive} of trials){
    assert.deepEqual(logical(fifo),logical(learned))
    assert.deepEqual(logical(adaptive),logical(learned))
  }
  const created=rows=>rows.reduce((sum,r)=>sum+r.pool.created,0)
  assert.equal(created(trials[0].adaptive),30)
  assert.equal(created(trials[5].adaptive),created(pooled))
  const medium=trials.find(t=>t.budget===16)
  assert.ok(created(medium.adaptive)<created(medium.fifo))
  const volume=rows=>rows.reduce((sum,r)=>sum+r.pool.allocatedBytes,0)
  assert.ok(volume(medium.adaptive)<volume(medium.fifo))
  assert.ok(trials[2].adaptive.some(r=>r.pool.evictions.some(e=>e.reason==='incompatible')))
  console.log('RESIDENCY '+JSON.stringify(trials))
  for(const idleBudget of [-1,1.5,NaN,33554433])await assert.rejects(
    renderer.draw(trace[3],false,{idleBudget}),/idle GPU budget/)
  const lastList=lists.at(-1)
  assert.equal(renderer.trimPool(),pooled.at(-1).pool.idleBytes)
  assert.equal(renderer.trimPool(),0)
  assert.ok(!lastList.dead)
  simulated=[47,47,0,0]
  const trimmed=await renderer.draw(trace[3],false,{gas:512})
  assert.equal(trimmed.resolveVisits,pooled.at(-1).demand)
  assert.equal(trimmed.geometryPasses,0)
  assert.equal(trimmed.pendingBytes,0)
  renderer.invalidate()
  await renderer.draw(trace[3],false,{gas:512})
  assert.ok(lastList.dead)
  const tiny=demandPool(device)
  tiny.begin(true,false)
  const firstLease=tiny.buffer(4096)
  tiny.release(firstLease)
  const secondLease=tiny.buffer(3072)
  assert.equal(firstLease,secondLease)
  assert.equal(tiny.size(secondLease),3072)
  const concurrent=tiny.buffer(3072)
  assert.notEqual(concurrent,secondLease)
  tiny.release(concurrent)
  tiny.release(secondLease)
  assert.ok(concurrent.dead)
  const small=tiny.buffer(128)
  assert.ok(firstLease.dead)
  tiny.release(small)
  for(let i=0;i<3;i++)tiny.begin(true)
  assert.ok(small.dead)
  const huge=tiny.texture('rgba32uint',2048,2048)
  tiny.release(huge)
  assert.ok(huge.dead)
  tiny.begin(true,false)
  const wide=tiny.texture('rgba32uint',1536,1024)
  const other=tiny.texture('rgba32uint',1600,1024)
  tiny.release(wide)
  tiny.release(other)
  assert.ok(wide.dead)
  assert.ok(tiny.stats().idleBytes<=32*1024*1024)
  tiny.clear()
  assert.equal(tiny.stats().totalBytes,0)
  // A repeatedly reused allocation should beat a larger one-off request.
  const merit=demandPool(device)
  merit.begin(true,true,4096)
  const hot=merit.buffer(2048)
  for(let i=0;i<4;i++){
    merit.release(hot)
    merit.begin(true,true,4096)
    assert.equal(merit.buffer(2048),hot)
  }
  const active=merit.texture('r32uint',32,32)
  merit.release(hot)
  merit.release(merit.texture('rgba32uint',16,16))
  assert.deepEqual(merit.stats().residents,['list'])
  const lose=merit.decide(4096,10000,100,4096)
  assert.ok(!lose.keep&&lose.displaced>10000&&!hot.dead)
  const win=merit.decide(4096,lose.displaced+101,100,4096)
  assert.ok(win.keep&&hot.dead&&!active.dead)
  merit.begin(true,true,0)
  assert.equal(merit.stats().idleBytes,0)
  assert.ok(hot.dead&&!active.dead)
  merit.clear()
  assert.ok(active.dead)
  delete materials.work
  // Exercise the isolated clock and four transitions with a software
  // fixture. No host timing from the mock is eligible for automatic use.
  simulated=[900,512,0,200000]
  const software={...gpu,requestAdapter:async()=>({isFallbackAdapter:true,
    features:new Set(['timestamp-query']),requestDevice:async()=>device})}
  const calibration=await calibrateShadows({materials,canvas,gpu:software})
  assert.equal(calibration.profile,null)
  const checks={schema:'mojulo.shadow-checks/1',device:'mock',hardwareMeasured:false,
    arms:Object.keys(calibration.samples.full[0]).filter(k=>calibration.samples.full[0].order.includes(k)),
    observations:Object.values(calibration.samples).flat().length*4,
    timestampProtocol:calibration.timestampQueries,softwareRejected:!calibration.profile}
  assert.ok(calibration.valid)
  for(const mode of ['full','512']){
    const rows=calibration.samples[mode]
    assert.equal(rows.length,6)
    assert.deepEqual(rows[0].order.slice().reverse(),rows[1].order)
    for(const row of rows){
      for(const name of row.order)assert.equal(row[name].gpuMs,1)
      assert.equal(row.direct.bytes,0)
      assert.equal(row.retain.allocated,0)
      assert.equal(row.build.allocated,calibration.bytes)
      assert.equal(row.release.allocated,4)
    }
  }
  await assert.rejects(calibrateShadows({materials,canvas,gpu:software,visible:()=>false}),/interrupted/)
  const identity={vendor:'fixture',isFallbackAdapter:false}
  calibration.adapter=identity
  for(const rows of Object.values(calibration.samples))for(const row of rows){
    row.direct.ms=10;row.build.ms=7;row.retain.ms=6;row.release.ms=9
  }
  // Fresh instances share only the serialized evidence. Times above are
  // fixture inputs, never hardware measurements.
  let savedEvidence=null,stamp=Date.now()
  const storage={getItem:()=>savedEvidence,setItem:(k,s)=>{savedEvidence=s},removeItem:()=>{savedEvidence=null}}
  const session=()=>createShadowKnowledge({storage,now:()=>stamp})
  const local=session()
  assert.equal(local.update(calibration).current.length,4)
  assert.ok(!savedEvidence.includes('factor'))
  const reopened=session()
  const restored=reopened.inspect(calibration)
  assert.equal(restored.due.length,0)
  for(const patch of [{work:-519},{width:1400},{timestampQueries:false},{faces:345},
    {adapter:{...identity,device:'other'}},{adapter:{...identity,isFallbackAdapter:true}}])
    assert.equal(reopened.inspect({...calibration,...patch}).profile,null)
  const rig={...gpu,requestAdapter:async()=>({info:identity,features:new Set(['timestamp-query']),requestDevice:async()=>device})}
  const auditStore=createShadowKnowledge({storage:null})
  auditStore.update({...calibration,work:surfaceWork('combined',64).code})
  const audit=await runAdaptive({audit:auditStore,gpu:rig,materials,canvas})
  assert.equal(audit.schema,'mojulo.hardware-audit/1')
  assert.equal(new Set(audit.samples.map(s=>s.order.join())).size,6)
  assert.equal(audit.audit.verdict,'invalid images') // fixture does not shade
  assert.ok(audit.audit.influenced>0)
  assert.equal(auditStore.inspect({...calibration,work:surfaceWork('combined',64).code}).current.length,4)
  const resume=await openGPU(canvas,materials,null,rig)
  assert.ok(resume.setShadowProfile(restored.profile))
  assert.equal((await resume.draw(trace[2])).shadowMerit.factor,1.3)
  resume.close()
  const config={materials,canvas,gpu:rig,knowledge:reopened}
  const beforeReuse=passes.length
  const reuse=await calibrateShadows(config)
  assert.equal(passes.length,beforeReuse)
  assert.equal(reuse.reused.length,4)
  assert.deepEqual(reuse.samples,{})
  const original=savedEvidence
  let tick=0
  const monitored=await openGPU(canvas,materials,null,rig,false,()=>tick+=20)
  monitored.setShadowProfile(restored.profile,(name,at)=>reopened.flag(calibration,name,at))
  await monitored.draw(trace[2])
  let result
  for(let i=0;i<44;i++)result=await monitored.draw(trace[i%2?2:3])
  monitored.close()
  const drifted=session().inspect(calibration)
  assert.equal(result.shadowWatch.samples,6)
  const done=device.queue.onSubmittedWorkDone
  let finishSample
  device.queue.onSubmittedWorkDone=()=>new Promise(resolve=>{finishSample=resolve})
  const late=await openGPU(canvas,materials,null,rig,false,()=>tick+=20)
  late.setShadowProfile(restored.profile)
  await late.draw(trace[2])
  await late.draw(trace[3])
  assert.equal(typeof finishSample,'function')
  late.setShadowProfile(restored.profile)
  finishSample()
  await Promise.resolve()
  await Promise.resolve()
  assert.equal((await late.draw(trace[3])).shadowWatch.samples,0)
  late.close()
  device.queue.onSubmittedWorkDone=done
  assert.deepEqual(drifted.due,['full.retain'])
  assert.deepEqual(drifted.drift,drifted.due)
  assert.equal(result.shadowMerit.factor,1)
  assert.equal(reopened.flag(calibration,'full.build',stamp-1),false)
  console.log('DRIFT '+JSON.stringify({schema:'mojulo.drift/1',hardwareMeasured:false,
    device:'mock',fixtureMs:20,baselineMs:6,movingFrames:44,...result.shadowWatch,
    preserved:drifted.current,dueAfterReload:drifted.due,finalFactor:result.shadowMerit.factor}))
  let time=0,slots=0,idleController=new AbortController(),installed
  const idle=async()=>{if(++slots===7)idleController.abort()}
  const maintenance=shadowMaintenance({knowledge:reopened,now:()=>time,idle})
  const setup=()=>({
    context:calibration,signal:idleController.signal,visible:()=>true,apply:p=>{installed=p},
    prepare:()=>{
      let i=0,ms=0
      // retain/release order alternates. Six consistent paired wins.
      const durations=[6,10,6,10,10,6,6,10,10,6,6,10,10,6]
      return {materials,canvas,gpu:rig,clock:()=>{if(i%2)ms+=durations[i>>1];i++;return ms}}
    }
  })
  const savedDrift=savedEvidence
  const interrupted=await maintenance.run(setup())
  assert.equal(interrupted.status,'interrupted')
  assert.equal(interrupted.spent,4)
  assert.equal(savedEvidence,savedDrift)
  assert.equal(installed,undefined)
  idleController=new AbortController()
  assert.equal(await maintenance.run(setup()),undefined)
  assert.equal(maintenance.remaining(),38)
  time+=61000
  assert.equal(await maintenance.run({...setup(),visible:()=>false}),undefined)
  const repaired=await maintenance.run(setup())
  assert.deepEqual(repaired,{status:'corrected',target:'full.retain',spent:42})
  assert.equal(maintenance.remaining(),0)
  assert.equal(installed.rules.full.retain.factor,1.4)
  assert.deepEqual(session().inspect(calibration).due,[])
  for(const name of drifted.current)assert.deepEqual(JSON.parse(savedEvidence)[0].entries[name],
    JSON.parse(original)[0].entries[name])
  time+=61000
  assert.equal(await maintenance.run(setup()),undefined)
  assert.equal(maintenance.remaining(),42)
  console.log('MAINTENANCE '+JSON.stringify({device:'mock',hardwareMeasured:false,interrupted,
    budgetAfterInterrupt:38,repaired,preserved:drifted.current,dueAfterReload:session().inspect(calibration).due}))
  savedEvidence=original
  const broken=JSON.parse(original)
  broken[0].entries['512.retain'].pairs[0][0]=null
  savedEvidence=JSON.stringify(broken)
  assert.deepEqual(session().inspect(calibration).due,['512.retain'])
  const partial=await calibrateShadows(config)
  assert.deepEqual(Object.keys(partial.samples),['512'])
  assert.equal(partial.reused.length,3)
  for(const row of partial.samples['512'])assert.deepEqual(row.order.slice().sort(),['release','retain'])
  const untouched=JSON.parse(savedEvidence)[0].entries['full.build']
  assert.deepEqual(untouched,JSON.parse(original)[0].entries['full.build'])
  savedEvidence=original
  reopened.forget(calibration,'full.build')
  assert.deepEqual(session().inspect(calibration).due,['full.build'])
  const retest=await calibrateShadows(config)
  assert.deepEqual(Object.keys(retest.samples),['full'])
  for(const row of retest.samples.full)assert.deepEqual(row.order.slice().sort(),['build','direct'])
  savedEvidence=original
  stamp+=31*86400000
  assert.equal(session().inspect(calibration).expired.length,4)
  assert.equal(session().inspect(calibration).due.length,4)
  stamp-=31*86400000
  const weak=structuredClone(calibration)
  for(const row of weak.samples.full)row.build.ms=9
  reopened.forget()
  assert.equal(savedEvidence,null)
  reopened.update(weak)
  stamp+=8*86400000
  assert.deepEqual(session().inspect(calibration).due,['full.build'])
  stamp-=8*86400000
  savedEvidence='invalid'
  assert.equal(session().inspect(calibration).profile,null)
  const blocked=createShadowKnowledge({storage:{getItem(){throw Error('blocked')}}})
  assert.equal(blocked.update(calibration).durable,false)
  assert.equal(blocked.inspect(calibration).current.length,4)
  blocked.forget()
  assert.equal(blocked.inspect(calibration).profile,null)
  const quota=createShadowKnowledge({storage:{...storage,setItem(){throw Error('quota')}}})
  assert.equal(quota.update(calibration).durable,false)
  assert.equal(quota.inspect(calibration).current.length,4)
  quota.forget()
  assert.equal(savedEvidence,null)
  console.log('KNOWLEDGE '+JSON.stringify({schema:'mojulo.knowledge-checks/1',device:'mock',
    hardwareMeasured:false,restored:reuse.reused,unchangedDraws:0,partialTrials:partial.samples['512'].length,
    actions:partial.samples['512'][0].order,protected:partial.reused,
    checks:['session reload','adapter isolation','detail change','timestamp support','selective corruption',
      'selective reset','confidence expiry','unavailable storage','clear']}))
  const lesson=shadowProfile(calibration)
  assert.equal(lesson.rules.full.build.factor,1.3)
  calibration.samples.full[0].mismatch=1
  assert.equal(shadowProfile(calibration).rules.full,undefined)
  calibration.samples.full[0].mismatch=0
  for(const row of calibration.samples.full)row.retain.ms=14
  const slower=shadowProfile(calibration)
  assert.equal(slower.rules.full.retain.factor,0)
  checks.synthetic={description:'Injected queue times test the decision rule only. No adapter measurements.',
    positive:lesson.rules.full,negative:slower.rules.full}
  const live=await openGPU(canvas,materials,null,{...gpu,requestAdapter:async()=>({
    info:identity,features:new Set(),requestDevice:async()=>device})})
  assert.ok(!live.setShadowProfile({...lesson,adapter:{...identity,vendor:'other'}}))
  assert.ok(live.setShadowProfile(lesson))
  const raised=await live.draw(trace[2])
  assert.equal(raised.shadowMerit.factor,1.3)
  assert.ok(raised.shadowMerit.keep)
  assert.ok(live.setShadowProfile(slower))
  assert.equal((await live.draw(trace[3])).shadowMerit.action,'recompute')
  assert.equal((await live.draw(trace[2])).shadowMerit.keep,false)
  assert.equal((await live.draw(trace[1],false,{gas:512,idleBudget:0})).shadowMerit.keep,false)
  materials.work=surfaceWork('combined',64)
  assert.equal((await live.draw(trace[3])).shadowMerit.learned,false)
  delete materials.work
  live.setShadowProfile(null)
  assert.equal((await live.draw(trace[2])).shadowMerit.learned,false)
  assert.equal(live.setShadowProfile({...lesson,rules:{full:{}}}),false)
  live.close()
  console.log('SHADOW_CHECKS '+JSON.stringify(checks))
  console.log('PASS isolated calibration, timestamps, eligibility, revision, matching and reset')
  const measured=await openGPU(canvas,materials,null,{...gpu,requestAdapter:async()=>({
    features:new Set(['timestamp-query']),requestDevice:async()=>device})})
  simulated=[1900,1024,0,10000]
  const trial=await measured.draw(next,false,{gas:'auto'})
  assert.ok(trial.control.probe)
  assert.equal(trial.control.calibration.keep,false)
  const cheap=await measured.draw(next,false,{gas:'auto'})
  assert.equal(cheap.control.policy,'bypass')
  assert.equal(cheap.meritBytes,0)
  assert.equal(cheap.mode,'full')
  measured.invalidate()
  const diagnostic=await measured.draw(next,false,{gas:1024,probe:true})
  assert.equal(diagnostic.probe.full,15)
  assert.equal(diagnostic.probe.decision,9)
  assert.equal(diagnostic.probe.render,14)
  await measured.drain()
  await assert.rejects(renderer.draw(next,false,{gas:512,probe:true}),/timestamps/)
  measured.close()
  await assert.rejects(renderer.draw(next,false,{gas:-1}),/budget/)
  lost.resolve({message:'test loss'})
  await lost.promise
  assert.deepEqual(log.slice(-2),['destroy','lost'])
  await assert.rejects(renderer.draw(frame),/closed/)
  assert.deepEqual(checkpoint(dir),before)
  console.log('PASS frame serialization, CPU reference, camera, command recording, readback and loss')
}finally{rmSync(dir,{recursive:true,force:true})}
