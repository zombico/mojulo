// Optional harness for the two large repository jobs. One queue per
// invocation. Never reduce the test selection to meet a memory target.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { parseArgs } from 'node:util'
import { headroom, admission } from '../../../control/lib/machine/wake.mjs'

const {values,positionals}=parseArgs({allowPositionals:true,options:{
  'memory-mib':{type:'string'},'plan':{type:'boolean'}
}})
const budget=values['memory-mib']===undefined?Infinity:Number(values['memory-mib'])
if(!(budget>0)||!positionals.length||positionals.some(k=>!['changed','critical'].includes(k)))
  throw Error('Use changed or critical, with optional --plan and --memory-mib N.')
const cwd=new URL('../../../control/',import.meta.url)
let allowance=4608 // provisional MiB for the transform host plus one test worker
for(const suite of positionals){
  const start=headroom()
  const gate=admission(start,budget,allowance)
  console.log(JSON.stringify({suite,workers:1,plan:!!values.plan,...gate}))
  if(!gate.fits){
    if(!process.exitCode)process.exitCode=2
    continue
  }
  if(values.plan)continue
  const tick=Date.now()
  let low=start.available
  function sample(){ low=Math.min(low,headroom().available) }
  const timer=setInterval(sample,250)
  try{
    const child=spawn(process.platform==='win32'?'npm.cmd':'npm',['run','test:'+suite],{
      cwd,stdio:'inherit',env:{...process.env,VITEST_MAX_WORKERS:'1'}
    })
    const [code,signal]=await once(child,'close')
    sample()
    // This measures host pressure, including other activity, not process RSS.
    const pressure=start.available-low
    allowance=Math.max(allowance,Math.ceil(pressure*1.25))
    console.log(JSON.stringify({suite,code,signal,ms:Date.now()-tick,pressureMiB:pressure,nextMiB:allowance}))
    if(signal||code!==0)process.exitCode=1
  }finally{ clearInterval(timer) }
}
