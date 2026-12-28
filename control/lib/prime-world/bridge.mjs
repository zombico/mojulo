import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
export const runtimeRoot=()=>process.env.MOJULO_WORLD_RUNTIME_DIR || resolve(process.cwd(),'..')
const worker=()=>resolve(runtimeRoot(),'world','studio.mjs')
export function sourceAvailable() {
  return Number(process.versions.node.split('.')[0])>=24 && existsSync(worker()) &&
    existsSync(resolve(runtimeRoot(),'research','cascade','violet.mjs'))
}
const run=promisify(execFile)
export async function invoke(input, agent = false) {
  const program = agent ? resolve(process.env.MOJULO_CONTROL_DIR || process.cwd(),'lib/prime-world/agent.mjs') : worker()
  const root=resolve(process.env.SQLITE_PATH || 'data/mojulo-lite.db')+'.prime-world'
  const pending=run(process.execPath,[program,root],{
    timeout:30000,maxBuffer:8*1024*1024,encoding:'utf8',
    env:{PATH:process.env.PATH,PYTHON:process.env.PYTHON,HOME:process.env.HOME}
  })
  pending.child.stdin.on('error',()=>{})
  pending.child.stdin.end(input)
  return JSON.parse((await pending).stdout)
}
