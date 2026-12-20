import {checks} from './checks.mjs'
import {createBatch} from "../../control/lib/world/compute.js"
import {pack,cpu,gpu,reduce} from "./packed.mjs"
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildSky} from '../world-alpha2/sky.mjs'
import {observe,weather} from '../world-alpha2/live.mjs'
import {bays} from '../world-alpha1/design.mjs'
import {createWorld} from '../../control/lib/world/contracts.js'
import {investigate} from '../../control/lib/world/concurrent.js'
import {prepare} from '../world-alpha3f/provider.mjs'

const provider = new URL('../world-alpha3f/provider.mjs',import.meta.url)
const decisions = JSON.parse(readFileSync(new URL('../world-alpha3e2/decisions.json',import.meta.url)))
const plans = Object.fromEntries(Object.entries(decisions).map(([id,d])=>[id,d.final]))
const sky = await buildSky()
const live = observe(sky)
const scene = {rain:live.rain.inputs,sky:live.sky.inputs,physicalRevision:sky.model.physicalRevision}
const owner = createWorld({world:'bellwater',epoch:'alpha3f',resources:{plans,scene},validate:()=>({ok:false})})
const {world,epoch,revision} = owner.snapshot()
const base = {world,epoch,revision}
const levels = [1.2,1.8,2.4,3,3.6]
const jobs = []
for(const a of levels) for(const b of levels) for(const c of levels)
  if(new Set([a,b,c]).size===3) jobs.push({id:'rain-'+jobs.length,policy:'rain',goals:[a,b,c]})
const request = {base,jobs,budget:jobs.length}
const packedWorker=new URL('./worker.mjs',import.meta.url)
const inspect=prepare(owner.snapshot())
const expected=jobs.map(job=>({id:job.id,...inspect(job)}))
assert.equal(expected.length,60)
assert.equal(expected.filter(r=>r.follow).length,51)
assert.equal(expected.reduce((s,r)=>s+r.evidence.evaluated,0),225047)
const start=performance.now()
const {create,globals}=await import('webgpu')
Object.assign(globalThis,globals)
const runtime=create([])
const adapter=await runtime.requestAdapter()
if(!adapter) throw Error('No WebGPU adapter')
const {vendor,architecture,description,isFallbackAdapter}=adapter.info
console.log({vendor,architecture,description,isFallbackAdapter})
const device=await adapter.requestDevice()
try {
  const code=readFileSync(new URL('./fit.wgsl',import.meta.url),'utf8')
  const dispatch=await createBatch(device,code)
  console.log({setupMs:performance.now()-start})
  const packed=()=>pack(scene.rain,jobs)
  const cold=performance.now()
  const first=packed()
  const scores=await gpu(first,dispatch)
  const proposals=reduce(first,scores)
  console.log({firstMs:performance.now()-cold,guarded:scores.filter(x=>x===-2).length})
  assert.deepEqual(proposals,expected)
  assert.deepEqual(reduce(first,scores,true),expected)
  assert.deepEqual(reduce(first,cpu(first),true),expected)
  console.log({groups:first.groups,bytes:first.data.byteLength})
  await checks(dispatch)
  await assert.rejects(dispatch(first.data,1,0),/BATCH_LIMIT/)
  const tick=async(url,workers)=>(await investigate(owner,request,url,{workers})).checked
  const modes={
    workers4:()=>tick(provider,4),
    packed4:()=>tick(packedWorker,4),
    packedCPU:()=>{const b=packed();return reduce(b,cpu(b))},
    webgpu:async()=>{const b=packed();return reduce(b,await gpu(b,dispatch))}
  }
  const samples={}
  const names=Object.keys(modes)
  const rounds=process.argv.includes('--quick')?1:8
  for(let r=0;r<rounds;r++) for(let i=0;i<names.length;i++) {
    const key=names[(r+i)%names.length]
    const t=performance.now()
    const answer=await modes[key]()
    const ms=performance.now()-t
    assert.deepEqual(answer,expected)
    ;(samples[key]??=[]).push(ms)
  }
  // Measure the packed evaluation paths without packing or host reduction.
  // GPU still includes upload, buffer allocation, copy, readback and disposal.
  for(let i=0;i<20;i++) {
    const t=performance.now()
    const a=cpu(first)
    const u=performance.now()
    const b=await gpu(first,dispatch)
    const v=performance.now()
    ;(samples.cpuEval??=[]).push(u-t)
    ;(samples.gpuEval??=[]).push(v-u)
    assert.deepEqual(reduce(first,a),expected)
    assert.deepEqual(reduce(first,b),expected)
  }
  for(const [name,times] of Object.entries(samples)) {
    const sorted=[...times].sort((a,b)=>a-b)
    const median=(sorted[Math.floor((times.length-1)/2)]+sorted[Math.floor(times.length/2)])/2
    console.log(name,median.toFixed(3),times.map(t=>t.toFixed(2)).join(' '))
  }
  assert.equal(owner.snapshot().revision,revision)
  const chosen=proposals[0].evidence.proposal
  const row=bays.map(id=>({...chosen[id].placement,...chosen[id].shape}))
  const {covers,next,sheltered}=live.project(row)
  const full=weather([...sky.model.patches,...covers])
  assert.equal(live.exposed-full.exposed,sheltered)
  const market=full.stores.get(live.marketKey)
  assert.deepEqual(next,market.access)
  const physical=live.rain.market(jobs[0].goals,'physical-check')
  const edits=bays.flatMap(resource=>Object.entries(chosen[resource]).map(([field,value])=>({resource,field,value})))
  const publication=physical.publish(physical.fork(edits))
  assert(publication.ok)
  assert.equal(publication.evidence.retained,market.store.report().retained[0].volume)
  console.log({sheltered,retained:publication.evidence.retained})
} finally { device.destroy() }
