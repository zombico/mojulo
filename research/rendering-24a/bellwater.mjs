// Deliberately separate. The original fixture generator imports Three core.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const run=(file,input)=>execFileSync(process.execPath,[fileURLToPath(new URL(file,import.meta.url))],{input,encoding:'utf8'})
const geometry=run('../../docs/4.0/world-engine/geometry/live.mjs',
  JSON.stringify({verify:['000000010101','000200111121'],weather:[1.8,25,-.22]}))
assert.deepEqual(JSON.parse(geometry),[[91,103,117,1320,12],[117,117,117,1080,160]])
console.log('PASS original Bellwater screen tests',geometry)
