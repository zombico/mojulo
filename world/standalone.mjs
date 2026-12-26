import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {checkpoint} from './host.mjs'
import {standalone} from './browser/portable.mjs'

export function exportHTML(directory){
  const data=checkpoint(directory)
  const root=mkdtempSync(join(tmpdir(),'mojulo-html-'))
  try{
    const dest=join(root,'static')
    execFileSync(process.execPath,[fileURLToPath(new URL('./browser/build.mjs',import.meta.url)),dest,...(data.bell?[]:['--no-bell'])])
    const bundle=JSON.parse(readFileSync(join(dest,'player.json'),'utf8'))
    return standalone(bundle,data)
  }finally{rmSync(root,{recursive:true,force:true})}
}
