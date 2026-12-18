import {it,expect} from 'vitest'
import {loadManifold} from '../scene/manifold-union.js'
import {createMould} from './create-mould.js'

const plan={stock:[40,40,12],keys:[[-15,-15,2,-1,3]],radialGap:.2,endGap:.3,
  feed:[0,0,2,2,13],vents:[],liftSamples:[0,.1,1,3,8]}
it('opens both plates and detects a trapped flange at an intermediate lift',async()=>{
  const {Manifold:M}=await loadManifold()
  const part=M.cylinder(8,8,8,48,true)
  expect(createMould(M,part,plan).audit.sampled_clear).toBe(true)
  const lip=M.cylinder(1,10,10,48).translate([0,0,2])
  const r=createMould(M,part.add(lip),plan).audit
  expect(r.sampled_clear).toBe(false)
  expect(r.upper.interference_mm3.at(-1)).toBe(0)
  expect(r.upper.interference_mm3[1]).toBeGreaterThan(0)
})
it('catches a disconnected port, a key through the part and short stock',async()=>{
  const {Manifold:M}=await loadManifold()
  const part=M.cylinder(8,8,8,48,true)
  expect(()=>createMould(M,part,{...plan,vents:[[14,0,1,1,13]]})).toThrow(/port/)
  expect(()=>createMould(M,part,{...plan,keys:[[0,0,2,-1,3]]})).toThrow(/Key/)
  expect(()=>createMould(M,part,{...plan,stock:[10,10,2]})).toThrow(/stock/)
})
