import { allowed, invoke } from './bridge.mjs'
import { documentHTML } from './ui.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store'}
const json=(body,status=200)=>Response.json(body,{status,headers})

export async function GET(req) {
  if(!await allowed(req)) return new Response('Prime World requires the local studio operator and Node 24 source checkout.',{status:403})
  return new Response(documentHTML,{headers:{...headers,'Content-Type':'text/html; charset=utf-8',
    'Content-Security-Policy':"default-src 'none'; img-src blob:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"}})
}

export async function POST(req) {
  if(!await allowed(req)) return json({error:'Operator access required'},403)
  const origin=req.headers.get('origin')
  let same=true
  if(origin) {
    try { same=new URL(origin).host===(req.headers.get('host')||new URL(req.url).host) }
    catch { same=false }
  }
  if(req.headers.get('x-prime-world')!=='studio' ||
    req.headers.get('content-type')?.split(';')[0]!=='application/json' ||
    !same)
    return json({error:'Use the same-origin studio'},403)
  const input=await req.text()
  if(Buffer.byteLength(input)>65536) return json({error:'Edit exceeds 64 KiB'},413)
  try {
    const result=await invoke(input)
    return json(result,result.error?(/^Stale|Already initialized/.test(result.error)?409:400):200)
  } catch {
    return json({error:'Prime World unavailable. Reload to check the saved turn.'},503)
  }
}
