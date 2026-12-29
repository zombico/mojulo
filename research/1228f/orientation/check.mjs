// Independent regression for the paths discovered in the reader trials.
// Uses installed bins only. No operator files, external services or agent needed.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'

if(process.argv.length!==3)throw Error('Pass the installed studio directory')
const bin=resolve(process.argv[2],'node_modules/.bin')
const cwd=mkdtempSync(join(tmpdir(),'studio orientation '))
const env={HOME:cwd,MOJULO_HOME:join(cwd,'data home'),PATH:process.env.PATH,
  MOJULO_SEMANTIC_INDEX_DISABLED:'1',MOJULO_UI_NO_FETCH:'1',npm_config_offline:'true'}
const run=(args,input)=>execFileSync(join(bin,args[0]),args.slice(1),
  {cwd,env,encoding:'utf8',timeout:90000,input:JSON.stringify(input),stdio:'pipe'})
const cli=(...args)=>JSON.parse(run(['mojulo',...args]))
const recipes=(...args)=>cli('script','recipes',...args)
const call=(tool,request)=>cli('call',tool,'--json',JSON.stringify(request))
const saves=()=>call('prime_world',{op:'list'})
const ref='lowtide'
const world=(op,fields={})=>call('prime_world',{op,ref,...fields})
const act=({tick,revision},action)=>world('act',{tick,revision,action})
const look=()=>JSON.parse(run(['mojulo-world','--studio',ref,'inspect']))
try {
  const intro=run(['mojulo','orient'])
  for(const phrase of ['prime_world','recipes --list','recipes --show','runtime.available','tick and revision'])
    assert.ok(intro.includes(phrase),phrase)
  const initial=saves()
  assert.equal(initial.runtime.available,true)
  assert.deepEqual(initial.refs,[])
  const start=world('create',{template:'harbour'})
  const lesson=act(start,{op:'learn',from:'Ren',skill:'signals'})
  assert.equal(lesson.tick,1)
  const draft=look()
  draft.definition.regions.Garden='place'
  draft.definition.links.push(['Tower','Garden'])
  run(['mojulo-world','--studio',ref,'edit','-'],draft)
  assert.deepEqual(recipes('--list').recipes,[])
  assert.deepEqual(saves().refs,[ref])
  const saved=world('inspect')
  assert.deepEqual([saved.tick,saved.revision],[1,1])
  const arrival=act(saved,{op:'walk',to:'Tower'})
  assert.equal(arrival.state.at,'Tower')
  const atGoal=look()
  assert.deepEqual(atGoal.definition,draft.definition)
  const check=world('inspect')
  assert.deepEqual([check.state.at,check.tick,check.revision],['Tower',2,1])
  assert.deepEqual(look(),atGoal)
  console.log('PASS named visit found with no recipes, lesson and author edit kept')

  const sofa=call('mint_solid',{kind:'furniture',title:'Bay sofa',spec:{like:'chesterfield',size:[1800,850,780]}})
  assert.ok(sofa.ref)
  const list=recipes('--list')
  assert.deepEqual(list.recipes,[{ref:sofa.ref,title:'Bay sofa'}])
  const show=()=>recipes('--show',sofa.ref)
  const before=show()
  assert.deepEqual(before.manifest.build.size,[1800,850,780])
  assert.throws(()=>recipes('--show',sofa.ref,'--replace'))
  assert.throws(()=>recipes('--show',sofa.ref,'--show',sofa.ref))
  assert.throws(()=>recipes('--show','missing'))
  assert.deepEqual(show(),before)
  call('update_sketch',{ref:sofa.ref,patch:[{op:'set',path:'/build/size/0',value:1900}],readout:'summary'})
  const after=show()
  before.manifest.build.size[0]=1900
  assert.deepEqual(after.manifest.build,before.manifest.build)
  assert.deepEqual(recipes('--list'),list)
  assert.deepEqual(saves().refs,[ref])
  assert.deepEqual(look(),atGoal)
  console.log('PASS same recipe, width changed, style kept, existing world untouched')
} finally {
  rmSync(cwd,{recursive:true,force:true})
}
