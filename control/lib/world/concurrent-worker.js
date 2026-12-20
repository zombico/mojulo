import {parentPort, workerData} from 'node:worker_threads'
import {immutableData} from './contracts.js'

// Trusted local modules only. Each worker sees the same frozen snapshot.
// Neither a live owner nor publication authority crosses the thread boundary.
const {prepare} = await import(workerData.url)
const inspect = await prepare(immutableData(workerData.snapshot))
if (typeof inspect !== 'function') throw Error('INVALID_PROVIDER')
parentPort.on('message', async ({index,job}) => {
  try {
    const result = immutableData(await inspect(immutableData(job)))
    parentPort.postMessage({index,result})
  } catch (error) {
    parentPort.postMessage({index,error:String(error?.message || error)})
  }
})
