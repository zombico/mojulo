import {options} from '../moonseed/garden.mjs'
import {plan as K} from './answers/K.mjs'
import {plan as R} from './answers/R.mjs'
import {plan as T} from './answers/T.mjs'
import {plan as M} from './answers/M.mjs'
import {plan as S} from './answers/S.mjs'
import {plan as V} from './answers/V.mjs'
export const entries={K,R,T,M,S,V}
export const route=Array.from({length:17},(_,i)=>({
  x:6+.38*i,y:5.8+.3*Math.sin(i*Math.PI/8),dt:i*.12
}))
export function cross(id,tolerance){
  const o={...options,launches:[2.2,1,1.6],route,tolerance}
  const result=entries[id](o)
  const {site,launch}=result
  const list=site<0?o.pads:[...o.pads,o.sites[site]]
  const heights=launch===null?[]:route.map(p=>Math.abs(result.expose(launch+p.dt).rise(p.x,p.y)))
  function expose(t){
    const a=result.expose(t)
    const count=a.lit.slice(0,o.pads.length).filter(v=>v!==null).length
    return {...a,count,which:site,list,o:{...o,t}}
  }
  return {...result,expose,heights}
}
