import {loadManifold} from '../scene/manifold-union.js'
import {solveEnclosure,toolStudy} from './enclosure.js'
import {integrationStudy} from './integration.js'
import {DRONE_ODM} from '../craft-shelf/drone-odm.js'
import {readMaster,toolingStl} from '../tooling/mould-io.js'
import {it,expect} from 'vitest'

const wasm=await loadManifold()
const frame=DRONE_ODM['frame-shell-camera']
const boxes=integrationStudy().layouts[2].boxes
it.skipIf(!wasm)('screens fit, battery removal, exported solids and sampled tool release',()=>{
  const {report,solids,outer,toolVoid}=solveEnclosure(wasm,{frame,boxes,heights:[55,75]})
  expect(report.trials.map(t=>t.height)).toEqual([55,75])
  expect(report.collisions).toEqual([])
  expect(report.service.withLidOff.sort()).toEqual(['bridge','controller','regulator'])
  expect(report.service.afterCarrierRemoval).toEqual([])
  for(const [id,b] of Object.entries(solids)){
    const decoded=readMaster(wasm,toolingStl(b))
    expect(decoded.volume()).toBeCloseTo(b.volume(),1)
    decoded.delete()
    if(id!=='bridge'){
      const tool=toolStudy(wasm.Manifold,outer,toolVoid,b,id==='lower')
      expect(tool.report.sampledClear).toBe(true)
      tool.core.delete()
      tool.cavity.delete()
    }
    b.delete()
  }
  outer.delete()
  toolVoid.delete()
},30000)
it.skipIf(!wasm)('rejects insufficient headroom',()=>{
  expect(()=>solveEnclosure(wasm,{frame,boxes,heights:[55]})).toThrow(/No enclosure fits/)
})
