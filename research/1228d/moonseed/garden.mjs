import {pond} from './bloom1/answer.mjs'
import {pads,stone} from './inherited/model.mjs'
export const sites=[[8.4,2],[7,9],[10.2,6.4]].map(([x,y])=>({x,y}))
export const names=['North','South','East']
export const options={pads,stones:[stone],speed:3.42,reach:3,sites,deadline:4}
export function outcome(t,mode,params={}){
 const o={...options,...params,t}
 // The fixed-site comparisons use the original contract with no sites to choose from.
 const selected=mode==='find'
 const added=mode>=0?o.pads.concat(sites[mode]):o.pads
 const w=selected?pond(o):pond({...o,pads:added,sites:[]})
 const which=selected?w.choice:mode
 const list=which<0?o.pads:o.pads.concat(sites[which])
 return {...w,which,o,list,count:w.lit.slice(0,o.pads.length).filter(v=>v!==null).length}
}
export function solve(params){
 const t=params.deadline??4
 return ['find',-1,0,1,2].map(k=>{const a=outcome(t,k,params);return {site:a.which,count:a.count}})
}
