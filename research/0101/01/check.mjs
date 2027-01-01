// The handoff is deliberately explicit. A state trace alone has no spatial units.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {simulateConcept} from '../../../control/lib/world/concept.js'
import {resolveStudy} from '../../../control/lib/prime-world/study.mjs'
import {machineGuide, MACHINE_PATHS} from '../../../control/lib/mcp/machine-guide.js'
import {createWorld,openWorld,harbourWorld,bindRecipe,previewRecipe} from '../../../world/index.mjs'
import {checkpoint} from '../../../world/host.mjs'
import {importWorld} from '../../../world/restore.mjs'

const port=()=>({pack:'pack_plan'})
const guide=machineGuide('simulation',port)
assert(MACHINE_PATHS.includes('study') && MACHINE_PATHS.includes('simulation'))
const {model}=JSON.parse(guide.match(/^run_experiment_sweep\((.*)\)$/m)[1])
function run(rate) {
  const result=simulateConcept({...model,initial:{...model.initial,rate}})
  assert(result.trace.every(({state})=>state.waiting+state.done===4))
  assert.equal(result.trace.find(({state})=>!state.waiting).step,Math.ceil(4/rate))
  return result.trace.map(({state})=>state.waiting)
}
const baseline=run(1), faster=run(2)
assert.deepEqual(run(3),[4,1,0,0,0])
const root=mkdtempSync(join(tmpdir(),'one-machine-'))
const path=join(root,'port')
const hash=image=>createHash('sha256').update(Buffer.from(image,'base64')).digest('hex')
const view=async (w,options={angle:-90,pitch:-20})=>(await w.render(options)).svg.match(/base64,([^"]+)/)[1]
try {
  const w=createWorld(path,harbourWorld())
  async function apply(counts,offset) {
    const blocks=[{tone:'floor',at:[0,0,-.25],size:[offset===2?7:13,6,.25]}]
    counts.forEach((count,step)=>{
      for(let row=0;row<count;row++)blocks.push({tone:'prop',at:[step-offset,row-1.5,0],size:[.55,.55,.65]})
    })
    const draft={kind:'greybox',title:'A queue in five turns',blocks}
    const {source,digest}=await resolveStudy({op:'previewStudy',ref:'queue-study',region:'Quay',
      change:{mode:'independent',draft,concept:'One column of markers per turn',
        proof:'Count waiting jobs in each column, from four to zero'}})
    const {pin}=previewRecipe(w.constitution,'Quay',source)
    bindRecipe(w,'Quay',source,digest)
    assert.deepEqual(openWorld(path).constitution.recipes.Quay,pin)
    return digest
  }
  const original=checkpoint(path)
  await assert.rejects(apply(baseline,2),/clear floor/)
  assert.deepEqual(checkpoint(path),original)
  const digest=await apply(baseline,5)
  const first=checkpoint(path), image=await view(w), exit=await view(w,{})
  const second=await apply(faster,5)
  assert.notEqual(second,digest)
  assert(await view(openWorld(path),{})===exit, 'Exit view changed')
  const revised=await view(openWorld(path))
  assert(revised!==image, 'No visible change looking at markers')
  const frames={exit,baseline:image,faster:revised}
  if(process.argv[2])for(const [name,data] of Object.entries(frames))
    writeFileSync(join(process.argv[2],name+'.png'),Buffer.from(data,'base64'),{flag:'wx'})
  assert(await view(importWorld(join(root,'old'),first))===image, 'Original view lost')
  assert.deepEqual([w.revision,w.current.tick,w.current.gas],[2,0,24])
  const pixels=Object.fromEntries(Object.entries(frames).map(([name,data])=>[name,hash(data)]))
  console.log(JSON.stringify({baseline,faster,digest,second,authorRevisions:w.revision,tick:w.current.tick,gas:w.current.gas,pixels},null,2))
} finally { rmSync(root,{recursive:true,force:true}) }
