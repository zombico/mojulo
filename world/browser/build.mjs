#!/usr/bin/env node
// Static, allowlisted client distribution. No save files or supervisor credentials.
import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {dirname, join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {gzipSync} from 'node:zlib'
import {make} from '../../docs/4.0/world-engine/geometry/fixtures/engine.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
const dest=resolve(process.argv[2]||'prime-browser')
const base='docs/4.0/world-engine/'
const read=name=>JSON.parse(readFileSync(join(root,base,name)))
const seed=read('seed.json')
const {screen,weather,training,codes,minimum}=seed
const distance=v=>v.reduce((a,n,i)=>a+((n-weather[i])/[.55,28,.24][i])**2,0)
const cell=training.map(distance).indexOf(Math.min(...training.map(distance)))
const samples=read('archive.json')[cell]
const score=x=>.35*Math.min(...x.slice(0,3))/117+.25*x[3]/1320+.4*x[4]/234
const candidates=codes.map((_,i)=>i).sort((a,b)=>score(samples[b])-score(samples[a])).slice(0,8).map(i=>codes[i])
const masks=JSON.parse(execFileSync(process.execPath,[join(root,base,'geometry/live.mjs')],{
  input:JSON.stringify({weather:[weather]})
}))
const files=['LICENSE','NOTICE','docs/pcb-04/engine.mjs','control/lib/world/contracts.js',
  'research/cascade/start/settlement.json','research/cascade/violet.mjs','research/pcb-integration-01/site.mjs',
  'world/harbour.json',...['bifrost','constitution','earth','indra','pixels','river-rules','scene','sky','turn',
  'browser/runtime','browser/client','browser/bell'].map(file=>'world/'+file+'.mjs')]
mkdirSync(dest)
for(const name of files){
  mkdirSync(dirname(join(dest,name)),{recursive:true})
  copyFileSync(join(root,name),join(dest,name))
}
copyFileSync(join(root,'world/browser/index.html'),join(dest,'index.html'))
copyFileSync(join(root,'world/browser/README.md'),join(dest,'README.md'))
copyFileSync(join(root,base,'geometry/fixtures/base/LICENSE'),join(dest,'THREE-LICENSE'))
writeFileSync(join(dest,'package.json'),'{"type":"module","private":true}')
writeFileSync(join(dest,'world/browser/inputs.mjs'),'export default '+JSON.stringify({screen,candidates,minimum,masks}))
// Preserve all the coordinates, including the precision used by the CPU depth test.
const {t,c}=make([])
const bytes=Buffer.concat([Buffer.from(new Float64Array(t).buffer),Buffer.from(new Float64Array(c).buffer)])
writeFileSync(join(dest,'world/browser/mesh.mjs'),'export const count='+t.length+';export const data="'+gzipSync(bytes).toString('base64')+'"')
console.log(dest)
