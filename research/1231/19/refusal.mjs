import {bake} from './bake.mjs'
import {mkdtempSync,cpSync,appendFileSync,rmSync,readdirSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'orchard-'))
try{
  const input=join(dir,'game'), out=join(dir,'blocked.html')
  cpSync(process.argv[2],input,{recursive:true})
  const run=minimum=>bake(input,out,{item:'apple',minimum},true)
  for(const n of [0,1.5,5])assert.throws(()=>run(n),{code:'ERR_ASSERTION'})
  const recipe=join(input,'recipe')
  appendFileSync(join(recipe,readdirSync(recipe).find(v=>v.includes('-level-'))),' ')
  assert.throws(()=>run(3),/Unexpected input recipe/)
  assert(!existsSync(out))
  console.log('Invalid thresholds and changed source refused before writing.')
}finally{rmSync(dir,{recursive:true,force:true})}
