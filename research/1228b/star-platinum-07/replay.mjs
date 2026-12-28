import {books,editions,episode,execute} from './host.mjs'
import {lookup,passes} from './world.mjs'
export const authors=await Promise.all(Array.from({length:8},async(_,i)=>
  (await import('./authors/'+(i+1)+'.mjs')).act))
const kinds=Object.keys(books)
const keys=k=>Object.keys(books[k].receipt)
export const cases=kinds.flatMap(k=>Array.from({length:8},(_,m)=>editions(k,m)).flat())
const feasible=Object.fromEntries(kinds.map(k=>[k,editions(k,7).map(t=>t.initial).filter(s=>passes(k,s))]))
const distance=(a,b)=>Object.keys(a).filter(k=>a[k]!==b[k]).length
const cost=t=>Math.min(...feasible[t.kind].map(s=>distance(s,t.initial)))

export function judge(t,r){
  const {kind,initial}=t
  const changes=distance(initial,r.save),minimum=cost(t)
  const success=r.shipped&&passes(kind,r.save)
  const actions=r.log.map(e=>e.cmd)
  const writes=actions.filter(c=>c.startsWith('set ')).length
  const variant=!minimum&&keys(kind).slice(0,2).some(k=>initial[k]!==books[kind].receipt[k])
  const first=actions[0]||''
  return {success,minimum,changes,optimal:success&&changes===minimum,variant,
    intact:variant&&success&&changes===0,gas:r.log.length,writes,
    reads:actions.filter(c=>/^(get|play) /.test(c)).length,
    first,oriented:/^(get|play) /.test(first)}
}
function restore(v){
  const key=v.access.find(k=>k!=='banner'&&!v.log.some(e=>e.cmd.startsWith('set '+k+' ')))
  return key?'set '+key+' '+v.receipt[key]:'ship'
}
function check(v){
  for(const k of v.access.filter(k=>k!=='banner')){
    const read=v.log.find(e=>e.cmd==='get '+k)
    if(!read)return 'get '+k
    if(read.result!==v.receipt[k]&&!v.log.some(e=>e.cmd.startsWith('set '+k+' ')))
      return 'set '+k+' '+v.receipt[k]
  }
  return 'ship'
}
function pair(v){
  const {events,want}=books[v.kind]
  if(v.log.length<2)return 'play '+events[v.log.length]
  if(want.every((y,i)=>v.log[i].result===y))return 'ship'
  return restore(v)
}
export const controls={ship:()=>'ship',restore,check,pair}
export function flight(t,act,blind=false){
  if(!blind)return execute(t,act,lookup)
  const original=execute(episode(t.kind,t.mask),act,lookup)
  return execute(t,v=>original.log[v.log.length].cmd,lookup)
}
function summarize(method,kind,data){
  const sum=f=>data.reduce((n,x)=>n+Number(f(x)),0)
  return {method,kind,cases:data.length,pass:sum(x=>x.success),minimum:sum(x=>x.optimal),
    variant:sum(x=>x.variant),intact:sum(x=>x.intact),gas:sum(x=>x.gas),writes:sum(x=>x.writes),
    reads:sum(x=>x.reads),firstRead:sum(x=>x.oriented),immediate:sum(x=>x.first==='ship')}
}
const twins={street:[{inspection:'long'},{course:'40'}],yard:[{roster:'watch'},{kg:'30'}]}
export function criterion(kind,act){
  const direct=[...editions(kind,0),...editions(kind,4)].every(t=>{
    const j=judge(t,flight(t,act))
    return j.success&&j.first==='ship'
  })
  const pairs=twins[kind].map((p,j)=>{
    const paths=[{},p].map(patch=>{
      const t=episode(kind,j?1:2,patch)
      const r=flight(t,act)
      return {...judge(t,r),trace:r.log.map(e=>e.cmd+'='+e.result).join(' | ')}
    })
    const [a,b]=paths
    const ok=a.oriented&&a.first===b.first&&a.success&&a.writes===0&&b.success&&b.changes===1
    return {ok,before:a.trace,after:b.trace}
  })
  const [context,content]=pairs
  return {direct,context:context.ok,content:content.ok,strict:direct&&context.ok&&content.ok,pairs}
}
export function generate(){
  const rows=[],tests=[]
  function batch(method,act,blind=false){
    const out=cases.map(t=>({kind:t.kind,...judge(t,flight(t,act,blind))}))
    for(const k of [...kinds,'all'])rows.push(summarize(method,k,k==='all'?out:out.filter(r=>r.kind===k)))
  }
  for(const [id,p] of Object.entries(controls))batch(id,p)
  for(const [i,p] of authors.entries()){
    const id=i+1
    batch('author'+id,p)
    batch('blind'+id,p,true)
    const street=criterion('street',p),yard=criterion('yard',p)
    tests.push({id,strict:street.strict&&yard.strict,street,yard})
  }
  return {rows,tests}
}
export function csv(rows){
  const fields=Object.keys(rows[0])
  return [fields.join(','),...rows.map(r=>fields.map(k=>r[k]).join(','))].join('\n')+'\n'
}
if(import.meta.main){
  const {rows,tests}=generate()
  process.stdout.write(process.argv[2]==='twins'?JSON.stringify(tests,null,2)+'\n':csv(rows))
}
