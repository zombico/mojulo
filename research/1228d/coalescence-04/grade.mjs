import {pack,arms} from './pack.mjs'
import {cases} from './cases.mjs'
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const close=(x,y)=>typeof x==='number' && Math.abs(x-y)<=1e-7
const same=(a,b)=>a===b||close(a,b)
function check(q,plan,meter){
  const {o,want,times,points}=q
  const input=structuredClone(o)
  const before={...meter}
  const out=plan(input)
  const reads=meter.reads-before.reads
  assert.equal(out.site,want.site,'site')
  assert.equal(out.launch,want.launch,'departure')
  assert.equal(out.count,want.count,'flowers')
  for(const t of times){
    const start=meter.reads
    const a=out.expose(t), b=want.expose(t)
    assert.equal(meter.reads,start,'exposure budget')
    assert.equal(a.lit.length,b.lit.length,'pad length')
    for(const [j,u] of b.lit.entries())assert(same(a.lit[j],u),'arrival')
    assert.equal(a.rings.length,b.rings.length,'ring count')
    const rings=a.rings.slice()
    for(const ring of b.rings){
      const k=rings.findIndex(v=>['x','y','at','r'].every(f=>close(v[f],ring[f])))
      assert(k>=0,'ring')
      rings.splice(k,1)
    }
    for(const {x,y} of points)assert(close(a.rise(x,y),b.rise(x,y)),'height')
  }
  assert.deepEqual(input,o,'input')
  const solves=meter.solves-before.solves
  assert(solves<=o.sites.length+1,'relay budget')
  assert(reads<=(o.sites.length+1)*o.launches.length*o.route.length,'sample budget')
  return {reads,solves}
}
export async function grade(ids=Object.keys(arms),sorted=false){
  const jobs=cases(), results={}
  if(sorted)for(const {o} of jobs)o.launches.sort((a,b)=>a-b)
  assert.equal(jobs.length,168)
  // The worked example in the original brief mistakenly called this safe.
  assert.equal(jobs[161].want.launch,null)
  const tmp=mkdtempSync(join(tmpdir(),'lantern-'))
  try{
    for(const id of ids){
      const dir=join(tmp,id)
      pack(dir,arms[id])
      const answer=readFileSync(new URL('./answers/'+id+'.mjs',import.meta.url))
      writeFileSync(join(dir,'answer.mjs'),answer)
      const {plan}=await import(pathToFileURL(join(dir,'answer.mjs')))
      const {meter}=await import(pathToFileURL(join(dir,'meter.mjs')))
      const row=results[id]={bytes:answer.length,passed:0,solves:0,reads:0,failures:{}}
      for(const [i,job] of jobs.entries()){
        try{
          const cost=check(job,plan,meter)
          row.solves+=cost.solves
          row.reads+=cost.reads
          row.passed++
        }catch(e){
          const reason=e.message.split('\n')[0]
          ;(row.failures[reason]??=[]).push(i)
        }
      }
    }
  }finally{rmSync(tmp,{recursive:true,force:true})}
  return results
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url)
  console.log(JSON.stringify(await grade(process.argv.length>2?process.argv.slice(2):undefined),null,2))
