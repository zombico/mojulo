// Reuse the actual knight's packed torso and upper arms. No image service,
// renderer, viewer, or playable combat controller is needed for this test.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {bindAssembly} from '../../../control/lib/graph/jigsaw-sand/compile.js'
import {planSheets} from '../../../control/lib/graph/jigsaw-sand/sheets.js'

const folder=mkdtempSync(join(tmpdir(),'knight-mounts-'))
try{
  const build=fileURLToPath(new URL('../../../control/scripts/praetor-sand/first.mjs',import.meta.url))
  execFileSync(process.execPath,[build,folder])
  const read=file=>readFileSync(join(folder,file))
  const knight=JSON.parse(read('first.json'))
  const {sheets}=planSheets(knight)
  const rig=knight.rig.filter(n=>['waist','trunk','armL','armR'].includes(n.id))
  const plan={version:1,parts:knight.parts,rig,motion:'biped'}
  const assets=Object.fromEntries(rig.map(n=>[n.part,read(plan.parts[n.part].block).toString('base64')]))
  const bind=p=>bindAssembly(p,assets).payload
  const arm=(p,id)=>p.rig.find(n=>n.id===id)
  const before=bind(plan)
  assert.equal(arm(before,'armL').part,arm(before,'armR').part)
  const revision=structuredClone(plan)
  arm(revision,'armL').at[1]+=10
  const after=bind(revision)
  const fixed=p=>p.rig.filter(n=>n.id!=='armL')
  assert.deepEqual(before.assets,after.assets)
  assert.deepEqual(fixed(before),fixed(after))
  assert.equal(arm(after,'armL').at[1]-arm(before,'armL').at[1],10)
  assert.deepEqual(bind(JSON.parse(JSON.stringify(plan))),before)
  console.log({mounts:knight.rig.length,parts:Object.keys(knight.parts).length,
    slots:sheets.flatMap(s=>s.slots).length,checked:rig.length,shared:arm(before,'armR').part,
    leftY:[arm(before,'armL').at[1],arm(after,'armL').at[1]],rightY:arm(after,'armR').at[1]})
}finally{
  rmSync(folder,{recursive:true,force:true})
}
