import {nativeModule} from './native.mjs'
import {preview,saveRecipe} from './creator.mjs'
import {resolveRecipe} from '../../lib/prime-world/recipes.mjs'
import { allowed, invoke } from './bridge.mjs'
import { documentHTML } from './ui.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
const headers={'Cache-Control':'private, no-store'}
const json=(body,status=200)=>Response.json(body,{status,headers})

export async function GET(req) {
  if(!await allowed(req)) return new Response('Prime World requires a local studio operator, Node 24 and the matching world runtime.',{status:403})
  const params=req.url&&new URL(req.url).searchParams
  if(params?.has('native')){
    try{
      const code=await nativeModule(params.get('native'))
      if(!code)return json({error:'Unknown renderer module'},404)
      return new Response(code,{headers:{...headers,'Content-Type':'text/javascript; charset=utf-8',
        'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}})
    }catch{return json({error:'Native viewport build unavailable'},503)}
  }
  if(params?.has('eyes')){
    if(!['revision','tick'].every(k=>/^\d+$/.test(params.get(k))))return json({error:'Missing view revision or tick'},400)
    const result=await invoke(JSON.stringify({op:'eyes',ref:params.get('eyes'),
      revision:Number(params.get('revision')),tick:Number(params.get('tick')),
      focus:params.get('focus')||undefined,angle:Number(params.get('angle')),pitch:Number(params.get('pitch'))}))
    if(result.error)return json(result,/^Stale/.test(result.error)?409:400)
    return json(result)
  }
  return new Response(documentHTML,{headers:{...headers,'Content-Type':'text/html; charset=utf-8',
    'Content-Security-Policy':"default-src 'none'; img-src blob:; frame-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"}})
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
  const bytes=Buffer.byteLength(input)
  // A checkpoint can contain the full practice and custody histories.
  if(bytes>1024*1024)return json({error:'Checkpoint exceeds 1 MiB'},413)
  try {
    let body
    try { body=JSON.parse(input) }
    catch { return json({error:'Invalid JSON'},400) }
    if(bytes>65536&&body?.op!=='import')return json({error:'Edit exceeds 64 KiB'},413)
    if(['createRecipe','saveRecipe','previewRecipe'].includes(body?.op)){
      try {
        const result=await (body.op==='previewRecipe'?preview(body):saveRecipe(body))
        return json(result,result.error?(/^Stale/.test(result.error)?409:400):200)
      } catch(e) {
        const error=e.code?'Recipe service unavailable':e.message
        return json({error},/^Stale/.test(error)?409:400)
      }
    }
    let request
    try { request=await resolveRecipe(body) }
    catch(e) { return json({error:/^(Choose a region|Missing library|Recipe exceeds)/.test(e.message)?e.message:'Invalid request or library unavailable'},400) }
    const result=await invoke(JSON.stringify(request))
    return json(result,result.error?(/^Stale|Already initialized/.test(result.error)?409:400):200)
  } catch {
    return json({error:'Prime World unavailable. Reload to check the saved turn.'},503)
  }
}
