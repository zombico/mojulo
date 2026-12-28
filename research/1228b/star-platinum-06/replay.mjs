import {readFileSync} from 'node:fs'
import {requests} from './instruments.mjs'
import {navigate,ordered,physical,gas} from './navigate.mjs'

export const pilots=Object.fromEntries(await Promise.all([...'abcdefgh'].map(async key=>
  [key,(await import('./pilots/'+key+'.mjs')).choose])))
export const worlds=JSON.parse(readFileSync(new URL('worlds.json',import.meta.url)))
export function orders(){
  const wide=[],compact=[]
  function spin(xs,target){
    for(const a of [xs,xs.slice().reverse()])for(let j=0;j<a.length;j++)
      target.push(a.slice(j).concat(a.slice(0,j)))
  }
  spin([0,1,2,3,4,5,6,7,8],wide)
  for(let i=0;i<9;i++)for(let j=i+1;j<9;j++)for(let k=j+1;k<9;k++)for(let l=k+1;l<9;l++)
    spin([i,j,k,l],compact)
  return {wide,compact}
}
const {wide,compact}=orders()
const methods=[['pairs','order',ordered],['early','order',ordered],['simple','physical',physical],
  ...['live','noHistory','scrambled'].flatMap(mode=>Object.entries(pilots).map(([k,p])=>[mode,k,p]))]

function run(d,q,[mode,pilot,choose]){
  const kind=d.kind,want=requests[kind][q],support=d.matches[q]
  const r={mode,pilot,kind,world:d.name,want:want.join('/'),wide:0,solvable:0,first:0,found:0,cost:0,
    compact:0,affordable:0,settled:0,selected:0,ambiguous:0,unmet:0,spent:0}
  function play(indices,isWide){
    const n=indices.reduce((sum,i)=>sum+Number(support.includes(i)),0)
    const {status,matches,cost}=navigate({kind,want,fields:indices.map(i=>d.fields[i]),choose,mode,
      read:(id,side)=>d.evidence[indices[id]][side]})
    if(cost>gas||matches.some(i=>!support.includes(indices[i])))throw Error('Invalid witness')
    if(isWide){
      r.wide++
      if(n){
        r.solvable++
        if(matches.length){r.found++;if(cost===2)r.first++}
        r.cost+=matches.length?cost:gas
      }
    }else{
      r.compact++
      r.spent+=cost
      if(4+n<=gas)r.affordable++
      if(status!=='unfinished'){
        if(matches.length!==n||cost<4+n||status!==(n===0?'unmet':n===1?'selected':'ambiguous'))
          throw Error('Unsound settlement')
        r.settled++;r[status]++
      }
    }
  }
  for(const xs of wide)play(xs,true)
  for(const xs of compact)play(xs,false)
  return r
}
export function generate(decks=worlds){
  const rows=[]
  for(const method of methods)for(const d of decks)for(let q=0;q<4;q++)rows.push(run(d,q,method))
  return rows
}
export function pool(rows){
  const groups=new Map()
  for(const r of rows)for(const kind of [r.kind,'both']){
    const key=[r.mode,r.pilot,kind].join('/')
    if(!groups.has(key))groups.set(key,{mode:r.mode,pilot:r.pilot,kind})
    const row=groups.get(key)
    for(const [k,v] of Object.entries(r))if(typeof v==='number')row[k]=(row[k]||0)+v
  }
  return Array.from(groups.values())
}
export function csv(rows){
  const keys=Object.keys(rows[0])
  return [keys.join(','),...rows.map(r=>keys.map(k=>r[k]).join(','))].join('\n')+'\n'
}
if(import.meta.main){
  const rows=generate()
  process.stdout.write(csv(process.argv[2]==='rows'?rows:pool(rows)))
}
