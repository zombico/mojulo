import {threadId} from 'node:worker_threads'
import {setTimeout as sleep} from 'node:timers/promises'

export function prepare(snapshot) {
  if (!Object.isFrozen(snapshot.resources.pier)) throw Error('mutable snapshot')
  return async job => {
    if (!Object.isFrozen(job)) throw Error('mutable job')
    if (job.delay) await sleep(job.delay)
    if (job.fail) throw Error('provider failure')
    if (job.exit) process.exit(0)
    if (job.invalid) return {evidence:1}
    return {follow:job.lead??false,evidence:job.thread?threadId:snapshot.resources.pier.width}
  }
}
