import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {discernIntent} from '../../../control/lib/mcp/intention.js'
import {intentionGuide} from '../../../control/lib/mcp/machine-guide.js'

const read = file => JSON.parse(readFileSync(new URL(file,import.meta.url)))
const base = '5d4011635e8ad8a06ac277628f169bd41ce91836'
const source = execFileSync('git',['show',base+':control/lib/mcp/intention.js'])
const before = (await import('data:text/javascript;base64,'+source.toString('base64'))).discernIntent
const category = ({path,mode}) => {
  if (!path) return 'ask'
  if (mode==='inspect') return 'inspect'
  if (path==='answer') return 'answer'
  if (path==='simulation' && mode==='guide') return 'trace'
  if (path==='scene' && mode==='snapshot') return 'both'
  if (path==='scene' && ['view','guide'].includes(mode)) return 'view'
  return 'other'
}
const needed = {
  answer:[],ask:[],inspect:[],trace:['run_experiment_sweep'],
  view:['create_sketch','export_model'],
  both:['run_experiment_sweep','create_sketch','export_model']
}
function score(file,strict) {
  const trials = read(file).map(([goal,brief],index)=>{
    const old=category(before(brief)), now=category(discernIntent(brief))
    const guide=intentionGuide(brief,()=>({pack:'test',schema:{}}))
    const tools=[...guide.matchAll(/^(\w+) · test$/gm)].map(m=>m[1])
    if(strict){
      assert.equal(now,goal,brief)
      assert.deepEqual(tools,needed[goal],brief)
      assert(!guide.includes(brief))
    }
    return {id:index+1,goal,old,now,tools}
  })
  function totals(key) {
    const count=fn=>trials.filter(t=>fn(t[key],t.goal)).length
    return {
      matched:count((a,b)=>a===b),unneededClarifications:count((a,b)=>a==='ask'&&b!=='ask'),
      missedAmbiguity:count((a,b)=>a!=='ask'&&b==='ask'),
      incompleteCombination:count((a,b)=>b==='both'&&a!=='both')
    }
  }
  return {n:trials.length,prior:totals('old'),current:totals('now'),trials}
}
const report = {base,development:score('cases.json',true),transfer:score('transfer.json',false)}
console.log(JSON.stringify(report,null,2))

// Optionally check final guidance against every real transport response,
// including the visits made before the additional ambiguity safeguards.
if (process.argv[2]) {
  const {explanation}=await import('../../../control/lib/mcp/explanation.js')
  const cases=read('cases.json')
  const ports={run_experiment_sweep:['pack_plan',[]],create_sketch:['pack_diagram',['title','manifest']],export_model:['pack_world',['ref']]}
  for(let n=1;n<=12;n++){
    const brief=cases[n>10?3:Math.floor((n-1)/2)][1]
    const guide=intentionGuide(brief,k=>{
      const [pack,required]=ports[k]
      return {pack,schema:{required}}
    })
    const {path}=discernIntent(brief)
    const reply=explanation({path,intent:brief},{register:'mixed',disclosure:'reflective'})
    const logged=readFileSync(process.argv[2]+'/'+n+'/logs/'+n+'/reply-1','utf8').split('\n[mcp]')[0].trim()
    assert.equal(logged,path?guide+'\n'+reply:guide)
  }
}
