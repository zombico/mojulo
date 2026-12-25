import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {violetRules} from './violet.mjs'
import {evaluateSite} from '../pcb-integration-01/site.mjs'
import {machine} from '../../docs/pcb-04/engine.mjs'
const path=p=>fileURLToPath(new URL(p,import.meta.url))
const dir=mkdtempSync(join(tmpdir(),'violet-'))
const original=readFileSync(path('start/settlement.json'))
const {site,revision,trace}=JSON.parse(original).data
const local=join(dir,'settlement.json')
function cli(args,input,error){
  const r=spawnSync(process.execPath,[path('../pcb-integration-02/pcb.mjs'),...args],{
    cwd:dir,input:typeof input==='string'?input:JSON.stringify(input),encoding:'utf8',timeout:10000})
  assert.equal(r.status,error?1:0,r.stderr)
  if(error)return assert.match(JSON.parse(r.stderr).error,error)
  return JSON.parse(r.stdout)
}
try{
  writeFileSync(local,original)
  const detour=['slip','sand','slip']
  const run=(name,input,err,rev=revision)=>cli(['run',name,String(rev)],input,err)
  for(const f of readdirSync(path('guides')).filter(f=>f.endsWith('.mjs'))){
    const name=f.slice(0,-4)
    const source=readFileSync(path('guides/'+f),'utf8')
    const {digest}=cli(['install',name],source)
    const mod=await import('./guides/'+f)
    for(const edition of ['short','long']){
      const input={edition,tide:3,walk:detour}
      const rules=violetRules(site,edition,3)
      const observe=tide=>{
        const program=evaluateSite({...site,tide})
        const res=machine(program.rules,trace)(program.facts).answers
        return {open:site.paths.map((_,i)=>res['open:'+i])}
      }
      const out=run(name,input)
      assert.equal(out.digest,digest)
      assert.deepEqual(out.result,mod.run({site,revision,input,rules,observe}))
      if(['bearings','compass','beacon'].includes(name))
        assert.equal(/Undo 1/.test(out.result.title+' '+out.result.text),edition==='short')
      if(name==='beacon') assert.match(out.result.text,/1 winning route\./)
    }
    console.log('Both editions, same installation',name)
  }
  const storm={edition:'short',tide:3,walk:['slip']}
  const fail=(input,reason)=>run('beacon',{...storm,...input},reason)
  fail({edition:undefined},/Choose edition/)
  fail({tide:1},/Unknown tide/)
  fail({walk:['ash']},/Bad start/)
  fail({walk:['slip','sand','prism']},/Illegal crossing/)
  fail({walk:['slip','sand','slip','sand','cobalt','prism','rose','mirror','light']},/budget exceeded/)
  fail({tide:2,walk:['slip','rose','prism','cobalt','light','pearl']},/after victory/)
  run('beacon',storm,/Stale revision/,3)
  assert.match(run('beacon',storm).result.text,/^2 winning routes/)
  assert.match(run('beacon',{...storm,edition:'long'}).result.text,/^12 winning routes/)
  assert.match(run('beacon',{...storm,tide:2}).result.text,/^295 winning routes/)
  assert.match(run('beacon',{...storm,tide:0}).result.text,/^345 winning routes/)
  const reordered={...site,points:site.points.toReversed()}
  assert.ok(violetRules(reordered,'short',3).won(['slip','sand','cobalt','prism','rose','mirror','light']))
  assert.deepEqual(readFileSync(local),original)
  console.log('PASS bad inputs, revision guard, route counts, stable lens IDs, unchanged settlement')
}finally{rmSync(dir,{recursive:true,force:true})}
