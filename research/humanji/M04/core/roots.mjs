import {fiction} from './fiction.mjs'
// The same references and revision discipline govern all three adapters.
export function freeze(x){
 if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(let v of Object.values(x))freeze(v);Object.freeze(x)}
 return x
}
export const roots=freeze({id:'tree/1+fiction/1',fiction,principles:['revision-bound identity','explicit units','closed evidence domain','observable consequences']})
export function level(depth,rain,volume,area=1){
 if(![depth,rain,volume,area].every(Number.isFinite)||depth<0||rain<0||area<=0)throw Error('invalid balance')
 let result=depth+rain+volume/area
 if(result< -1e-9)throw Error('overdraw')
 return Math.max(0,result)
}
export function scopeOf(scope){
 if(!['world','revision','boundary','obligation'].every(k=>typeof scope?.[k]==='string'&&scope[k].trim()))throw Error('invalid scope')
 return freeze(structuredClone(scope))
}
