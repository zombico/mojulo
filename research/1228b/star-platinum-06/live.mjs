// Run only purchased readings. No replay table is loaded.
import {instruments,requests} from './instruments.mjs'
import {testSeeds} from './navigate.mjs'

export async function trial(name='Slate-0.6',q=0,rule='a',order='0123'){
  if(!/^[a-h]$/.test(rule)||!/^([0-8]{4}|[0-8]{9})$/.test(order))throw Error('Invalid trial')
  const {choose}=await import('./pilots/'+rule+'.mjs')
  for(const d of instruments())if(d.name===name){
    const want=requests[d.kind][q]
    if(!Number.isInteger(q)||!want)throw Error('Choose request 0 to 3')
    const indices=Array.from(order,Number)
    const r=testSeeds(d,indices,want,choose)
    return {name,want,rule,order,options:indices.map(i=>d.fields[i]),...r}
  }
  throw Error('Unknown world')
}
if(import.meta.main){
  const [name,q,rule,order]=process.argv.slice(2)
  console.log(JSON.stringify(await trial(name,q===undefined?0:Number(q),rule,order),null,2))
}
