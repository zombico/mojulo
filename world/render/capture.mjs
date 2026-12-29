import {png} from '../virtual-gpu.mjs'
import {createMaterials,retainedCPU} from './frame.mjs'
import {stillwater} from './stillwater.mjs'
import {surfaceWork} from './manifestation.mjs'
import {checkGas} from './merit.mjs'

// A capture is one cold pass. A previous viewer's cache cannot subsidise it.
let materials
export function capture(frame,{gas='full',taps=0}={}){
  const work=surfaceWork('combined',taps)
  if(gas==='full')gas=Infinity
  checkGas(gas)
  materials??=createMaterials(stillwater())
  const {w,h,rgb,merit}=retainedCPU().draw(frame,{...materials,work},{gas})
  const budget={taps,gas:gas===Infinity?'full':gas,spent:merit?.spent??null,
    deferred:merit?.deferred??0,deferredSamples:merit?.deferredSamples??0}
  return {png:png(w,h,rgb),budget}
}
