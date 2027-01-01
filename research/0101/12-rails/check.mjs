// Node 24, no packages. Run from any directory. --write refreshes the comparison.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {rehearseChoices} from '../../../control/lib/world/choices.js'
import {compare,reversals,trial} from './probe.mjs'
const here=name=>new URL(name,import.meta.url)
const read=name=>JSON.parse(readFileSync(here(name)))
const summary={}
for(const name of ['stealth','racing','farming','tactics','rhythm','story']){
  const {calls,timing,orientation}=read(name+'.json')
  assert.match(orientation,/Virtual Cosmos Cube/)
  const genre=orientation.match(/Optional study · ([^ ]+)/)[1]
  assert.equal(genre,name==='story'?'story-adventure':name)
  assert.equal(timing.filter(s=>!s.startsWith('forward_context ')).length,calls.length)
  assert(calls.length<=6)
  const batches=calls.filter(c=>c.endings)
  const unique=new Set()
  const versions=new Set()
  let trials=0,steps=0
  for(const {args:{play},tool,endings,digest} of batches){
    assert.equal(tool,'run_experiment_sweep')
    const {results}=rehearseChoices(play)
    assert.deepEqual(results.map(r=>[r.turn,r.outcome]),endings)
    assert.equal(createHash('sha256').update(JSON.stringify(results)).digest('hex'),digest)
    trials+=results.length
    versions.add(JSON.stringify(play.rules))
    for(const r of results){
      steps+=r.turn
      unique.add(JSON.stringify([r.at,r.keys]))
    }
  }
  const play=batches.at(-1).args.play
  const outcomes={}
  for(const r of rehearseChoices(play).results)outcomes[r.outcome]=(outcomes[r.outcome]||0)+1
  const changes=reversals(play)
  const individual=Object.keys(play.locations).map(at=>compare(play,[at]))
  const universal=compare(play)
  const repeats=[...play.rules.actions].filter(k=>Object.keys(play.locations).every(at=>trial(play,at,k.repeat(24)).outcome==='win'))
  summary[name]={genre,paid:calls.length,firstBatch:calls.indexOf(batches[0])+1,batches:batches.length,
    errors:calls.filter(r=>r.error).length,trials,steps,distinctTapes:unique.size,ruleVersions:versions.size,
    outcomes,example:changes[0]??null,individual,universal,repeats}
  console.log(name,trials,steps,outcomes,changes[0],universal,individual.map(r=>r.tape??r.status))
}
if(process.argv.includes('--write'))writeFileSync(here('summary.json'),JSON.stringify(summary,null,2)+'\n')
else assert.deepEqual(summary,read('summary.json'))
