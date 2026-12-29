// The installed CPU renderer and the offline player ship the same bake.
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

export function stillwater(){
  const root=mkdtempSync(join(tmpdir(),'stillwater-'))
  try{
    mkdirSync(join(root,'lab'))
    execFileSync(process.execPath,[fileURLToPath(new URL('../../research/rendering-24a/bake.mjs',import.meta.url))],{cwd:root})
    return readFileSync(join(root,'lab/field24576.bin'))
  }finally{rmSync(root,{recursive:true,force:true})}
}
