import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,normalize} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import vm from 'node:vm'
import {checkInputs,checkText,checkRelease,reads,reviewed,studioPreload} from './preservation.mjs'

const here=dirname(fileURLToPath(import.meta.url))
const read=p=>readFileSync(p,'utf8')
const json=p=>JSON.parse(read(p))
const files=dir=>readdirSync(dir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile())
  .map(f=>join(f.parentPath,f.name).slice(dir.length+1)).sort()

// Follow static module edges from public entries plus reviewed external reads.
// The generated browser graph is checked separately below.
function trace(dir){
  const meta=json(join(dir,'package.json'))
  const pending=[...Object.values(meta.exports),...Object.values(meta.bin)]
  const seen=new Set()
  while(pending.length){
    const file=normalize(pending.pop())
    if(seen.has(file))continue
    seen.add(file)
    const source=read(join(dir,file))
    if(reads[file])pending.push(...reads[file])
    if(!file.endsWith('js'))continue
    const mod=new vm.SourceTextModule(source,{identifier:file})
    for(const specifier of mod.dependencySpecifiers)if(specifier.startsWith('.'))
      pending.push(join(dirname(file),specifier))
  }
  const host=read(join(here,'../../control/app/prime-world/native.mjs'))
  assert(host.includes(studioPreload),'Review the installed Studio viewport preload')
  checkInputs([...seen,studioPreload])
}

function verify(cwd){
  const run=(...args)=>execFileSync(process.execPath,args,{cwd,encoding:'utf8',env:{...process.env,NODE_PATH:''}})
  const info=JSON.parse(run(join(here,'pack.mjs'),cwd))
  execFileSync('tar',['xzf',info.archive],{cwd})
  const dir=join(cwd,'package'),paths=files(dir)
  checkRelease(dir,paths)
  trace(dir)
  assert.equal(read(join(dir,'README.md')),read(join(here,'USAGE.md')))
  assert(read(join(dir,'README.md')).includes('mojulo-world-runtime-'+info.version+'.tgz'))
  for(const [,target] of read(join(dir,'README.md')).matchAll(/\]\(([^)]+)\)/g))assert(paths.includes(target),target)
  for(const p of ['app/prime-world/ui.mjs','app/prime-world/creator-ui.mjs','app/prime-world/viewport-ui.mjs',
    'lib/mcp/tools/prime-world.js','lib/prime-world/agent.mjs']){
    checkText(p,read(join(here,'../../control',p)),true)
  }
  const player=join(cwd,'player')
  run('--import',pathToFileURL(join(dir,studioPreload)).href,join(dir,'world/browser/build.mjs'),player,'--no-bell')
  const {shell,modules}=json(join(player,'player.json'))
  checkText('player shell',shell,true)
  for(const label of ['Suggested route','Preview next turn','Edit the layout'])assert(shell.includes(label),label)
  const names=Object.keys(modules)
  for(const p of files(player)){
    if(p.startsWith('research/'))assert(reviewed.includes(p)&&names.includes(p),p)
    checkText(p,read(join(player,p)),p.endsWith('.md')||p.endsWith('.html'))
  }
  // No loose archive content alongside the player. Every static source must
  // be part of the embedded graph and come from this package or the builder.
  const generated=['inputs','mesh','stillwater'].map(p=>'world/browser/'+p+'.mjs')
  const expected=[...names,'LICENSE','NOTICE','THREE-LICENSE','README.md','index.html','package.json','player.json']
  assert.deepEqual(files(player),expected.sort())
  for(const p of names)assert(paths.includes(p)||generated.includes(p),p)
  const cli=(...args)=>JSON.parse(run(join(dir,'world/cli.mjs'),...args))
  cli('pass','create','pass')
  const report=cli('pass','guide','Sanctuary','0')
  assert.equal(report.cost,5)
  writeFileSync(join(cwd,'route.json'),JSON.stringify(report))
  assert.equal(cli('pass','guide','Sanctuary','20','route.json').status,'hold')
  cli('pass','guide-step','Sanctuary','route.json','0')
  const fresh=cli('pass','guide','Sanctuary','0','route.json')
  assert.equal(fresh.cost,4)
  assert.equal(fresh.note.tick,1)
  assert.equal(fresh.adaptation.result,'shortened')
  console.log('PASS',paths.length,'package files,',reviewed.length,'research inputs,',names.length,'player modules, guide and one-step review')
}

if(!vm.SourceTextModule){
  execFileSync(process.execPath,['--experimental-vm-modules',fileURLToPath(import.meta.url)],{stdio:'inherit'})
}else{
  assert.throws(()=>checkInputs([...reviewed,'research/notes.md']),/Unreviewed/)
  assert.throws(()=>checkInputs(reviewed.slice(1)),/Missing runtime/)
  assert.throws(()=>checkText('world.js','Our offerings'),/Review release/)
  for(const label of ['Star Platinum','# Offerings','## Stand']){
    assert.throws(()=>checkText('guide',label,true),/Review release/)
  }
  checkText('game','Offering chest. Transfer duty with offer W.',true)
  const cwd=mkdtempSync(join(tmpdir(),'release-check-'))
  try{verify(cwd)}finally{rmSync(cwd,{recursive:true,force:true})}
}
