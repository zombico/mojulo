import {keys,duties,nodes} from './concepts.mjs'

export const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
export const mask=s=>[...s].reduce((m,k)=>m|(1<<keys.indexOf(k)),0)
export const names=m=>keys.filter((k,i)=>m&(1<<i)).join('')
const count=1<<keys.length
export const sets=Array.from({length:keys.length+1},()=>[])
for(let m=0;m<count;m++)sets[names(m).length].push(m)
const size=Array.from({length:64},(_,i)=>i.toString(2).split('1').length-1)
// A table row is a six-bit answer for one fully specified world.
export function table(duty){
  const rules=duties[duty].map(rule=>rule.split(':')[1].split(' ').map(mask))
  return Uint8Array.from({length:count},(_,w)=>rules.reduce((v,terms,i)=>
    v|(terms.some(t=>(w&t)===t)?1<<i:0),0))
}
// Pool all completions with the same purchased observations. Bits that vary
// inside that equivalence class cannot be certified, even by a perfect reader.
function values(truth){
  const yes=new Uint8Array(count),no=new Uint8Array(count),out=new Float64Array(count)
  for(let m=0;m<count;m++){
    yes.fill(0);no.fill(0)
    for(let w=0;w<count;w++){
      yes[w&m]|=truth[w]
      no[w&m]|=63^truth[w]
    }
    let total=0
    for(let w=0;w<count;w++)total+=6-size[yes[w&m]&no[w&m]]
    out[m]=total/count
  }
  return out
}
const leaf=Object.fromEntries(Object.keys(duties).map(k=>[k,values(table(k))]))
export const score=(node,m)=>mean([...node].map(k=>leaf[k][m]))
export const groups=[['RVPS'],['RV','PS'],['R','V','P','S']]
export function frontier(node,gas){
  const pool=sets[gas]
  const top=Math.max(...pool.map(m=>score(node,m)))
  const best=pool.filter(m=>score(node,m)===top)
  return {top,best:best.map(names),near:pool.filter(m=>score(node,m)>=top*.95).length}
}
export function assess(node,plan){
  if(!nodes.includes(node)||plan.length!==6||new Set(plan).size!==6||
    [...plan].some(k=>!keys.includes(k)))throw Error('Invalid plan')
  return Array.from({length:7},(_,i)=>score(node,mask(plan.slice(0,i))))
}
export function budget(gas){
  return groups.map(nodes=>mean(nodes.map(n=>frontier(n,gas).top)))
}
if(import.meta.main){
  for(let g=0;g<=12;g++)console.log(g,budget(g))
  for(const n of nodes)console.log(n,frontier(n,6))
}
