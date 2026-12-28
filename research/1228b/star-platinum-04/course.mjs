// A shared one-step memory. Readings persist, the previous instrument setting
// lasts one step. A matched pair also measures one relation, at no extra stop.
import {facts,duties,keys} from '../star-platinum-01/concepts.mjs'
export const targets=Object.keys(duties)
export const stations='ABCDGHIJL'
export const relay={AB:'E',CH:'E',JL:'E',DB:'F',GH:'F',HI:'F',BH:'F',AJ:'K',LC:'K',DI:'K'}
export const bit=k=>1<<keys.indexOf(k)
export const gas=6
export const addresses=[...stations].map(k=>k+' '+facts[k])
export function advance(seen,last,k){
  const extra=relay[last+k]
  return seen|bit(k)|(extra?bit(extra):0)
}
export function fly(path){
  let seen=0,last=''
  if(path.length>gas||new Set(path).size!==path.length)throw Error('Six distinct visits at most')
  for(const k of path){
    if(!stations.includes(k))throw Error('Unknown station')
    seen=advance(seen,last,k)
    last=k
  }
  return seen
}
export function enumerate(n,visit){
  function walk(path,seen){
    if(path.length===n)return visit(path,seen)
    const last=path.at(-1)||''
    for(const k of stations)if(!path.includes(k))walk(path+k,advance(seen,last,k))
  }
  walk('',0)
}
