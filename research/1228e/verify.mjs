import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const source = path => fileURLToPath(new URL(path,import.meta.url))
const cwd = mkdtempSync(join(tmpdir(),'engineering-'))
const node = (script,...args) => execFileSync(process.execPath,[source(script),...args],{cwd,stdio:'inherit'})
try {
  const report = JSON.parse(execFileSync(process.execPath,[
    source('controls.mjs'),source('../../'),source('../1228d1/groundfall/')
  ],{cwd,encoding:'utf8'}))
  assert.equal(report.motion.pairs,24)
  assert.deepEqual(report.motion.passingLateralMm,[0,97.03])
  console.log('Hydro, unsupported inference, preview grants and planted feet passed.')
  for (const script of ['check.mjs','guard-test.mjs'])
    execFileSync(process.execPath,[script],{cwd:source('adapt/'),stdio:'inherit'})
  node('../../world/guidance.test.mjs')
  node('../../world/render/view.test.mjs')
  node('../../world/instruments.test.mjs')
  node('games.test.mjs')
  node('crossing/check.mjs')
  node('survey/calibrate.mjs')
  node('survey/clock.mjs')
  execFileSync(process.env.PYTHON||'python3',[source('survey/verify.py')],{cwd,stdio:'inherit'})
  execFileSync(process.execPath,['--experimental-vm-modules',source('harbour/check.mjs')],{cwd,stdio:'inherit'})
} finally {
  rmSync(cwd,{recursive:true,force:true})
}
