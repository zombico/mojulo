// Trusted, self-contained story programs. A child process bounds the call, not a security sandbox.
import fs from 'node:fs'
import {machine} from '../../docs/pcb-04/engine.mjs'
import {evaluateSite} from '../pcb-integration-01/site.mjs'
const {source,project,input,describe}=JSON.parse(fs.readFileSync(0,'utf8'))
const mod=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
if(typeof mod.run!=='function'||typeof mod.help!=='string'||!mod.help.trim()||mod.help.length>6000)throw Error('Export help (nonempty string up to 6000 characters) and run')
if(describe)console.log(JSON.stringify({help:mod.help}))
else{
  const {site,revision,trace}=project
  const evidence=[],cache=new Map()
  function observe(tide){
    if(!cache.has(tide)){
      if(cache.size>=64)throw Error('64 distinct levels per request')
      const {rules,facts}=evaluateSite({...site,tide})
      const result=machine(rules,trace)(facts)
      const ran=result.trace.filter(t=>t.ran).length
      evidence.push({tide,ran,reused:result.trace.length-ran})
      cache.set(tide,{dry:Object.fromEntries(site.points.map(p=>[p.id,result.answers['dry:'+p.id]])),
        open:site.paths.map((_,i)=>result.answers['open:'+i])})
    }
    return structuredClone(cache.get(tide))
  }
  const context={site:structuredClone(site),revision,input,observe}
  if (mod.game === 'violet-channel/1') {
    const {violetTurn}=await import('../cascade/violet.mjs')
    context.rules=violetTurn(site,input,observe)
  }
  const result=await mod.run(context)
  if(result===undefined)throw Error('Return JSON data')
  console.log(JSON.stringify({result,evidence}))
}
