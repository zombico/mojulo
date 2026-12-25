import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { currentSpaceId } from '../../lib/roles/scope.js'
import { isAuthEnabled, SESSION_COOKIE, verifySessionToken } from '../../lib/auth/session.js'

const worker=()=>resolve(process.cwd(),'..','world','studio.mjs')
export function available() {
  return Number(process.versions.node.split('.')[0])>=24 && existsSync(worker()) &&
    existsSync(resolve(process.cwd(),'..','research','cascade','violet.mjs'))
}
export async function allowed(req) {
  if (!available() || currentSpaceId()!==null) return false
  if (!isAuthEnabled()) return true
  const claims=await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value,process.env.CONTROL_PLANE_PASSWORD)
  return claims?.r==='admin'
}
const run=promisify(execFile)
export async function invoke(input) {
  const root=resolve(process.env.SQLITE_PATH || 'data/mojulo-lite.db')+'.prime-world'
  const pending=run(process.execPath,[worker(),root],{
    timeout:30000,maxBuffer:8*1024*1024,encoding:'utf8',
    env:{PATH:process.env.PATH,PYTHON:process.env.PYTHON,HOME:process.env.HOME}
  })
  pending.child.stdin.on('error',()=>{})
  pending.child.stdin.end(input)
  return JSON.parse((await pending).stdout)
}
