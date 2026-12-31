// Fault injection in a disposable CLI child. The normal filesystem writes
// the first half of the actual HTML, then the process dies without cleanup.
import fs from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {createWorld,harbourWorld} from '../../../world/index.mjs'
import {checkpoint} from '../../../world/host.mjs'
import {readCheckpoint} from '../../../world/checkpoint.mjs'

if(process.env.TEST_STOP_HTML){
  const write=fs.writeFileSync
  fs.writeFileSync=(file,data,options)=>{
    if(typeof data==='string'&&data.includes('id="payload">')&&data.length>50000){
      write(file,data.slice(0,data.length>>1),options)
      process.kill(process.pid,'SIGKILL')
    }
    return write(file,data,options)
  }
  syncBuiltinESMExports()
}else{
  const root=fs.mkdtempSync(join(tmpdir(),'publish-test-'))
  try{
    const dir=join(root,'save')
    createWorld(dir,harbourWorld())
    const expected=checkpoint(dir)
    const cli=fileURLToPath(new URL('../../../world/cli.mjs',import.meta.url))
    const run=(name,stop=false)=>spawnSync(process.execPath,[
      ...stop?['--import',import.meta.url]:[],cli,dir,'export',join(root,name)
    ],{encoding:'utf8',env:{...process.env,...stop?{TEST_STOP_HTML:'1'}:{}}})
    const original=join(root,'first.html'),next=join(root,'next.html')
    const first=run('first.html')
    assert.equal(first.status,0,first.stderr)
    const bytes=fs.readFileSync(original,'utf8')
    assert.deepEqual(readCheckpoint(bytes),expected)
    const cut=run('next.html',true)
    assert.equal(cut.signal,'SIGKILL',cut.stderr)
    assert(!fs.existsSync(next),'partial export reached final name')
    assert.equal(fs.readFileSync(original,'utf8'),bytes)
    assert.deepEqual(checkpoint(dir),expected)
    const orphans=fs.readdirSync(root).filter(n=>n.startsWith('.mojulo-player-'))
    assert.equal(orphans.length,1)
    const partial=fs.statSync(join(root,orphans[0],'player')).size
    assert(partial>0&&partial<Buffer.byteLength(bytes))
    const retry=run('next.html')
    assert.equal(retry.status,0,retry.stderr)
    assert.deepEqual(readCheckpoint(fs.readFileSync(next,'utf8')),expected)
    const collision=run('first.html')
    assert.notEqual(collision.status,0)
    assert.match(collision.stderr,/EEXIST|exists/)
    assert.equal(fs.readFileSync(original,'utf8'),bytes)
    console.log(JSON.stringify({partial,complete:Buffer.byteLength(bytes),signal:cut.signal,
      visiblePartial:false,unchanged:true,restored:true,collisionRefused:true,privateTemps:orphans.length}))
  }finally{fs.rmSync(root,{recursive:true,force:true})}
}
