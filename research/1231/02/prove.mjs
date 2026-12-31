// Run each assertion file in its own process. A file can contain many assertions.
import {worldSuites} from '../../../world/suites.mjs'
import {spawnSync} from 'node:child_process'
import {resolve,join} from 'node:path'
import {mkdirSync,writeFileSync,globSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const repo=fileURLToPath(new URL('../../../',import.meta.url))
if(!process.argv[2])throw Error('Provide a scratch output directory')
const out=resolve(process.argv[2])
mkdirSync(out,{recursive:true})
const files=[...new Set([...worldSuites({pcb:true,control:true}),...globSync('world/**/*test.mjs',{cwd:repo}).sort().map(p=>p.slice(0,-4)),'packages/world-runtime/preservation.test'])]
const results={}
for(const f of files){
  const file=f+'.mjs'
  const result=spawnSync(process.execPath,[file],{cwd:repo,encoding:'utf8',maxBuffer:8*1024*1024})
  writeFileSync(join(out,f.replaceAll('/','-')+'.log'),result.stdout+'\n'+result.stderr)
  results[file]=result.status===0?'pass':result.signal||result.error?.message||'fail'
  console.log(results[file],file)
  writeFileSync(join(out,'results.json'),JSON.stringify(results,null,2)+'\n')
}
if(Object.values(results).some(x=>x!=='pass'))process.exitCode=1
