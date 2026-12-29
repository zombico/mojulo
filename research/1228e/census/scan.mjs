// Index one committed tree. Package hooks run only in a disposable archive.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,posix,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {render} from './view.mjs'
import {entries as runtimeEntries} from '../../../packages/world-runtime/preservation.mjs'
import {areas} from './areas.mjs'

const here = fileURLToPath(new URL('.',import.meta.url))
const root = resolve(here,'../../..')
const deps = join(root,'control/node_modules')
if (process.argv.length!==3) throw Error('Supply a new report directory outside the checkout')
const out = resolve(process.argv[2])
if (out===root || out.startsWith(root+'/') || existsSync(out)) throw Error('Choose a new location outside the checkout')
const requireControl = createRequire(join(root,'control/package.json'))
const {init,parse} = requireControl('es-module-lexer')
const babel = requireControl('next/dist/compiled/babel/parser')
function jsxImports(source) {
  const result=[]
  function visit(node) {
    if (!node || typeof node!=='object') return
    if (['ImportDeclaration','ExportAllDeclaration','ExportNamedDeclaration','ImportExpression'].includes(node.type) && node.source)
      result.push({n:node.source.value})
    for (const value of Object.values(node)) visit(value)
  }
  visit(babel.parse(source,{sourceType:'module',plugins:['jsx'],createImportExpressions:true}).program)
  return result
}
await init
const temp = mkdtempSync(join(tmpdir(),'mojulo-census-'))
const src = join(temp,'source')
const read = path => readFileSync(path,'utf8')
const json = path => JSON.parse(read(path))
const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:64*1024*1024})
const env = {PATH:process.env.PATH,HOME:temp,TMPDIR:temp,NODE_PATH:'',MOJULO_HOME:join(temp,'home'),
  SQLITE_PATH:join(temp,'home','studio.db'),npm_config_loglevel:'error',npm_config_cache:join(temp,'cache'),npm_config_update_notifier:'false'}
const run = (cwd,cmd,args,input) => execFileSync(cmd,args,{cwd,env,input,encoding:'utf8',maxBuffer:64*1024*1024})
const node = (cwd,...args) => run(cwd,process.execPath,args)
const unpack = (file,dir) => {
  mkdirSync(dir,{recursive:true})
  run(temp,'tar',['xzf',file,'--strip-components=1','-C',dir])
  return run(temp,'tar',['tzf',file]).trim().split('\n').map(x=>x.replace(/^package\//,'')).sort()
}

function packages() {
  const control = join(src,'control')
  symlinkSync(deps,join(control,'node_modules'),'dir')
  const coreInfo = json(join(control,'package.json'))
  const ui = json(join(control,'ui-package/package.json'))
  run(control,'npm',['pack','--offline','--pack-destination',temp])
  const mods = join(temp,'install/node_modules')
  const core = join(mods,'mojulo')
  const coreFiles = unpack(join(temp,'mojulo-'+coreInfo.version+'.tgz'),core)
  // Share lockfile dependencies, never the checkout's world source.
  assert.ok(!existsSync(join(deps,'@mojulo/world-runtime')),'Use a clean control dependency tree')
  symlinkSync(deps,join(core,'node_modules'),'dir')
  const list = () => JSON.parse(run(core,process.execPath,['lib/prime-world/agent.mjs',join(temp,'empty')],'{"op":"list"}'))
  const alone = list()
  const registry = JSON.parse(node(core,join(here,'surface.mjs')))
  const built = JSON.parse(node(src,'packages/world-runtime/pack.mjs',temp))
  const worldFiles = unpack(built.archive,join(mods,'@mojulo/world-runtime'))
  const together = list()
  if(!coreInfo.dependencies['@mojulo/world-runtime']) {
    assert.equal(alone.runtime.status,'missing')
    assert.ok(!Object.hasOwn(alone,'refs'))
  }
  assert.deepEqual(together.refs,[])
  assert.equal(together.runtime.available,true)
  assert.equal(together.runtime.version,built.version)
  node(src,'world/browser/build.mjs',join(temp,'web'),'--no-bell')
  const browser = Object.keys(json(join(temp,'web/player.json')).modules).sort()
  const absentScripts = registry.scripts.filter(s=>!coreFiles.includes('scripts/'+s+'.mjs'))
  assert.deepEqual(absentScripts,[])
  return {registry,alone,together,coreFiles,worldFiles,browser,versions:{
    core:coreInfo.version,ui:ui.version,runtime:built.version,engine:coreInfo.engines.node,
    runtimeDependency:coreInfo.dependencies['@mojulo/world-runtime']??null}}
}

function group(path) {
  const parts=path.split('/')
  if (parts.length===1) return '(root)'
  const depth = path.startsWith('control/lib/graph/') ? 4 : path.startsWith('control/lib/') ? 3 :
    /^(control|research|packages|plugins|docs|world)$/.test(parts[0]) ? 2 : 1
  return parts.slice(0,Math.min(parts.length-1,depth)).join('/')
}

function inventory(entries,pack) {
  const byPath = new Map(entries.map(e=>[e.path,e]))
  const dest = {core:pack.coreFiles.map(p=>'control/'+p),runtime:pack.worldFiles.map(p=>
    Object.hasOwn(runtimeEntries,p)?'packages/world-runtime/'+runtimeEntries[p]:p),
    browser:pack.browser}
  const generated = {}
  for (const [target,paths] of Object.entries(dest)) {
    generated[target]=[]
    for (const path of paths) {
      const row=byPath.get(path)
      if (row) row.targets.push(target)
      else generated[target].push(path)
    }
  }
  const paths=[...byPath.keys()]
  const byBlob=new Map()
  const edges=new Map()
  const unresolved=[], skipped=[]
  const suffixes=['','.js','.mjs','.cjs','.json','.jsx','/index.js','/index.mjs','/index.jsx']
  for (const row of entries) {
    const {path,blob}=row
    if (!byBlob.has(blob)) byBlob.set(blob,[])
    byBlob.get(blob).push(path)
    if (!/\.(?:[mc]?js|jsx)$/.test(path)) continue
    let imports
    try {
      const source=read(join(src,path))
      imports=path.endsWith('.jsx') ? jsxImports(source) : parse(source)[0]
    }
    catch { skipped.push(path); continue }
    for (const {n} of imports) {
      if (!n || (!n.startsWith('.')&&!n.startsWith('@/'))) continue
      const base=posix.normalize(n.startsWith('@/')?'control/'+n.slice(2):posix.join(posix.dirname(path),n))
      const to=suffixes.map(s=>base+s).find(p=>byPath.has(p))
      if (!to) {unresolved.push([path,n]);continue}
      if (row.group===group(to)) continue
      const pair=[row.group,group(to)]
      const key=pair.join('|')
      if (!edges.has(key)) edges.set(key,{from:pair[0],to:pair[1],code:0,checks:0,example:null})
      const edge=edges.get(key)
      if (row.check) edge.checks++
      else {edge.code++;edge.example??=[path,to]}
    }
  }
  const duplicates=[...byBlob.values()].filter(ps=>ps.length>1 && ps.some(p=>/\.(?:[mc]?js|jsx|py|wgsl)$/.test(p)))
  const groups=Object.entries(Object.groupBy(entries,r=>r.group)).map(([name,rows])=>({
    name,files:rows.length,checks:rows.filter(r=>r.check).length,
    ...Object.fromEntries(Object.keys(dest).map(k=>[k,rows.filter(r=>r.targets.includes(k)).length]))
  }))
  for (const [target,files] of Object.entries(dest)) {
    const matched=groups.reduce((n,g)=>n+g[target],0)
    assert.equal(matched+generated[target].length,files.length,target)
  }
  for (const area of areas) {
    for (const p of area.paths) assert.ok(byPath.has(p),area.name+' missing '+p)
    for (const t of area.tools) assert.ok(pack.registry.normal.flat.includes(t),area.name+' missing tool '+t)
  }
  assert.equal(paths.length,new Set(paths).size)
  assert.equal(groups.reduce((n,r)=>n+r.files,0),paths.length)
  return {groups,generated,duplicates,edges:[...edges.values()],unresolved,skipped,entries}
}

try {
  const revision=git('rev-parse','HEAD').trim()
  const tree=git('rev-parse',revision+'^{tree}').trim()
  const entries=git('ls-tree','-rz',revision).split('\0').filter(Boolean).map(line=>{
    const [info,path]=line.split('\t')
    const [,type,blob]=info.split(' ')
    assert.equal(type,'blob')
    return {path,blob,group:group(path),targets:[],check:/(^|\/)(?:test|verify|check|audit)(?:[.-]|$)|\.test\./.test(path)}
  })
  mkdirSync(src)
  mkdirSync(env.MOJULO_HOME)
  git('archive',revision,'--output='+join(temp,'source.tar'))
  run(src,'tar',['xf',join(temp,'source.tar')])
  const pack=packages()
  const report={revision,tree,areas,...pack,...inventory(entries,pack)}
  const html=render(report)
  mkdirSync(out,{recursive:true})
  writeFileSync(join(out,'Mojulo-E01.json'),JSON.stringify(report)+'\n')
  writeFileSync(join(out,'Mojulo-E01.html'),html)
  console.log({revision,files:entries.length,groups:report.groups.length,edges:report.edges.length,
    core:pack.coreFiles.length,runtime:pack.worldFiles.length,browser:pack.browser.length,
    alone:pack.alone,together:pack.together,output:out})
} finally {
  rmSync(temp,{recursive:true,force:true})
}
