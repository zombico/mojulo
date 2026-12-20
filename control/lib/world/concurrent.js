import {Worker} from 'node:worker_threads'
import {immutableData} from './contracts.js'

function check(ok, code) {
  if (!ok) throw Object.assign(Error(code),{code})
}
const unique = list => Array.isArray(list) && new Set(list).size === list.length

// Priority affects admission, never result order. Workers pull one job at a time.
// The caller chooses the trusted module independently of the JSON request.
export async function investigate(owner, request, provider, {workers=2,timeoutMs=60000}={}) {
  const snapshot = owner.snapshot()
  const {base,jobs,priority=[],budget} = immutableData(request)
  const current = () => check(base?.world===snapshot.world && base.epoch===snapshot.epoch &&
    base.revision===snapshot.revision && owner.snapshot().revision===snapshot.revision,'STALE')
  current()
  check(provider instanceof URL && provider.protocol==='file:', 'PROVIDER')
  check(Number.isSafeInteger(workers) && workers>0 && Number.isInteger(timeoutMs) &&
    timeoutMs>0 && timeoutMs<=2147483647 && Number.isSafeInteger(budget) && budget>=0,'BUDGET')
  check(Array.isArray(jobs),'JOBS')
  const ids = jobs.map(j=>j.id)
  check(unique(ids) && ids.every(id=>typeof id==='string' && id.trim()),'JOBS')
  const indices = new Map(ids.map((id,i)=>[id,i]))
  check(unique(priority) && priority.every(id=>indices.has(id)),'PRIORITY')
  for (const {id,links=[]} of jobs)
    check(unique(links) && links.every(other=>indices.has(other) && other!==id),'LINKS')

  const queue = [...new Set([...priority,...ids])].slice(0,budget)
  const results = new Map()
  const pool = []
  let cursor = 0, timer
  try {
    await new Promise((resolve,reject)=>{
      if (!queue.length) return resolve()
      timer = setTimeout(()=>reject(Error('TIMEOUT')), timeoutMs)
      for (let i=0;i<Math.min(workers,queue.length);i++) {
        const worker = new Worker(new URL('./concurrent-worker.js',import.meta.url),
          {workerData:{url:provider.href,snapshot}})
        pool.push(worker)
        let active
        function next() {
          if (cursor===queue.length) return
          active = indices.get(queue[cursor++])
          worker.postMessage({index:active,job:jobs[active]})
        }
        worker.on('error',reject)
        worker.on('exit',code=>reject(Error('WORKER_EXIT '+code)))
        worker.on('message',({index,error,result})=>{
          try {
            current()
            check(index===active && !results.has(index),'WORKER_REPLY')
            if (error!==undefined) throw Error('JOB '+ids[index]+': '+error)
            check(typeof result?.follow==='boolean' && Object.hasOwn(result,'evidence'),'EVIDENCE')
            results.set(index,result)
            if (results.size===queue.length) resolve()
            else next()
          } catch (err) { reject(err) }
        })
        next()
      }
    })
  } finally {
    clearTimeout(timer)
    await Promise.all(pool.map(worker=>worker.terminate()))
  }
  current()
  const checked=[],pending=[],open=[]
  for (const [i,{id,links=[]}] of jobs.entries()) {
    if (!results.has(i)) {
      pending.push(id)
      continue
    }
    const {evidence,follow} = results.get(i)
    checked.push({id,evidence,follow})
    if (follow) for (const target of links)
      if (!results.has(indices.get(target))) open.push({from:id,target})
  }
  return immutableData({base,admitted:queue,checked,pending,open,complete:pending.length===0})
}
