// Use the original census at its exact revision. Never equate a file edge with a function call.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {join,posix,resolve} from 'node:path'
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const cwd=process.cwd(),out=resolve(process.argv[2])
const read=p=>readFileSync(p,'utf8')
const d=JSON.parse(read(join(out,'census/Mojulo-E01.json')))
const trace=JSON.parse(read(join(out,'trace/traces.json')))
for(const group of Object.values(trace))if(group['index.mjs']){group['packages/world-runtime/index.mjs']=group['index.mjs'];delete group['index.mjs']}
const requireControl=createRequire(join(cwd,'control/package.json'))
const {init,parse}=requireControl('es-module-lexer')
const babel=requireControl('next/dist/compiled/babel/parser')
await init
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
assert.equal(git('rev-parse','HEAD'),d.revision)
const changed=new Set(git('diff','--name-only','HEAD').split('\n'))
const source=p=>changed.has(p)?git('show','HEAD:'+p):read(p)
const entries=new Map(d.entries.map(x=>[x.path,x]))
const suffixes=['','.js','.mjs','.cjs','.json','.jsx','/index.js','/index.mjs','/index.jsx']
const sources={},imports={},unresolved=[]
function jsx(text){
  const found=[]
  function visit(n){
    if(!n||typeof n!=='object')return
    if(['ImportDeclaration','ExportAllDeclaration','ExportNamedDeclaration','ImportExpression'].includes(n.type)&&n.source)
      found.push({n:n.source.value})
    for(const value of Object.values(n))visit(value)
  }
  visit(babel.parse(text,{sourceType:'module',plugins:['jsx'],createImportExpressions:true}).program)
  return found
}
for(const row of d.entries){
  const p=row.path
  if(!/\.(?:[mc]?js|jsx)$/.test(p))continue
  const text=source(p)
  if(p.startsWith('control/lib/mcp/tools/')&&!row.check){
    for(const match of text.matchAll(/\bname\s*:\s*['"]([a-z_0-9]+)['"]/g)){
      const name=match[1]
      ;(sources[name]??=new Set()).add(p)
    }
  }
  for(const {n} of (p.endsWith('.jsx')?jsx(text):parse(text)[0])){
    if(!n||(!n.startsWith('.')&&!n.startsWith('@/')))continue
    const base=posix.normalize(n.startsWith('@/')?'control/'+n.slice(2):posix.join(posix.dirname(p),n))
    const dep=suffixes.map(s=>base+s).find(k=>entries.has(k))
    if(dep)(imports[dep]??=new Set()).add(p)
    else unresolved.push([p,n])
  }
}
assert.deepEqual(unresolved,d.unresolved)
for(const e of d.entries){
  e.readers=[...imports[e.path]??[]]
  e.traces=Object.keys(trace).filter(k=>Object.hasOwn(trace[k],e.path))
}
for(const t of d.registry.tools){
  t.sources=[...sources[t.name]??[]]
  assert.ok(t.sources.length,t.name)
}
for(const f of d.registry.facets){
  if(!f.lowers)continue
  f.source='control/'+f.lowers.split('#')[0]
  assert.ok(entries.has(f.source),f.source)
}
for(const [label,files] of Object.entries(trace)){
  for(const p of Object.keys(files)){
    if(!entries.has(p)&&!d.generated.core.includes(p))throw Error('Unmapped '+label+' '+p)
  }
}
const acted={}
for(const label of Object.keys(trace)){
  const folder=join(out,'trace',label)
  const calls={}
  for(const file of readdirSync(folder).filter(f=>/^coverage-.*json$/.test(f))){
    for(const script of JSON.parse(read(join(folder,file))).result){
      const [prefix,stem]=[['/node_modules/mojulo/','control/'],['/node_modules/@mojulo/world-runtime/','']].find(([k])=>script.url.includes(k))??[]
      if(!prefix)continue
      const path=stem+script.url.split(prefix).at(-1)
      for(const fn of script.functions){
        const name=fn.functionName,count=fn.ranges[0].count
        if(!count||!name||!trace[label][path]?.includes(name))continue
        const id=path+'#'+name
        calls[id]=(calls[id]??0)+count
      }
    }
  }
  acted[label]=calls
}
const keys=['control/lib/graph/era/stage.js#buildStageGeometry','control/lib/graph/form/room-light.js#solveRoomLight','control/lib/mcp/tools/visual-observation.js#openingFrame','control/lib/prime-world/runtime.mjs#loadRuntime','world/indra.mjs#indra','world/bifrost.mjs#bifrost','world/light.mjs#propagateLight','world/light.mjs#bindLight','world/light.mjs#compileLight','world/light.mjs#route','world/crossing.mjs#manifest','world/crossing.mjs#witness','world/render/frame.mjs#createProjection','world/light.mjs#qualifyLight','world/light.mjs#materialLight']
d.observed=Object.fromEntries(keys.map(k=>[k,Object.fromEntries(Object.keys(trace).map(t=>[t,acted[t][k]??0]))]))
for(const k of keys.slice(0,2))assert.equal(d.observed[k].create*d.observed[k].export,1)
assert.ok(d.observed[keys[2]].export)
assert.ok(d.observed[keys[6]].learn)
assert.ok(d.observed[keys[7]].draw)
assert.equal(d.observed[keys[7]].export,0)
d.traces=trace
d.packGaps=[]
for(const [p,n] of unresolved){
  const targets=entries.get(p).targets
  if(!targets.length)continue
  let reason
  if(n.startsWith('../mobile-suit/')&&source(p).includes('optionalPackModule'))reason='Optional Mobile Suit import with a fallback'
  else if(p==='packages/world-runtime/index.mjs'&&d.worldFiles.includes(n.slice(2)))reason='Resolved in the assembled world package'
  else if(p.startsWith('world/browser/')&&d.generated.browser.includes(posix.join('world/browser',n)))reason='Generated by the player build'
  else if(p==='docs/4.0/world-engine/geometry/fixtures/base/world.mjs'&&source('docs/4.0/world-engine/geometry/fixtures/engine.mjs').includes("replace(/^import"))reason='Fixture read as text with its original import stripped'
  else throw Error('Review '+p+' '+n)
  d.packGaps.push({p,n,reason})
}
writeFileSync(join(out,'inventory.json'),JSON.stringify(d))
console.log(d.registry.tools.filter(t=>t.sources.length!==1).map(t=>t.name),d.entries.reduce((n,e)=>n+e.readers.length,0))
