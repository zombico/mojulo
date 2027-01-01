import assert from 'node:assert/strict'
import fs from 'node:fs'
import { discernIntent } from '../../../control/lib/mcp/intention.js'
import { intentionGuide } from '../../../control/lib/mcp/machine-guide.js'
const read = path => JSON.parse(fs.readFileSync(new URL(path,import.meta.url)))
const briefs = read('./briefs.json')
const lookup = name => ({pack:'pack_test',schema:{required:['value']}})
const trials = []
for(const [name, path, mode] of [['scene','scene','import'],['world','world','guide'],['audit','world','inspect'],['unclear',null,'clarify']]){
  const brief=briefs[name]
  const calls=[]
  const answer=intentionGuide(brief,k=>{calls.push(k);return lookup(k)})
  assert.deepEqual(discernIntent(brief),{path,mode})
  const ports=[...new Set(calls)]
  const expected=name==='scene'?['create_sketch','export_model','update_sketch']:path?['prime_world']:[]
  assert.deepEqual(ports,expected)
  assert(!answer.includes(brief))
  if(path){
    assert.match(answer,/pack_test · requires value/)
    for(const excluded of ports){
      const limited=intentionGuide(brief,k=>k===excluded?null:lookup(k))
      assert.match(limited,/unavailable/)
      assert(!limited.includes(excluded))
    }
  }
  if(name==='audit')assert.doesNotMatch(answer,/op:"act"|learn|teach|create_sketch/)
  trials.push({name,path,mode,ports})
}
for(const invalid of [42,null,{},'', '   ','A'.repeat(2001)])assert.throws(()=>discernIntent(invalid))
const checks=read('./probes.json').map(([path,mode,brief],index)=>{
  const got=discernIntent(brief)
  const result=got.path===path && got.mode===mode?'match':got.path===null?'abstain':got.path===path?'mode':'path'
  return {test:index+1,...got,result}
})
const earlier=[]
for(const [file,expect] of [['../18/briefs.json',{game:'game',science:null,architecture:'scene',device:'object',animation:null}],['../20/commissions.json',{maker:'scene',heir:'scene'}]]){
  const archive=read(file)
  for(const [id,target] of Object.entries(expect)){
    const got=discernIntent(archive[id])
    earlier.push({id,target,...got})
  }
}
const report={trials,checks,earlier}
if(process.argv.includes('--record'))fs.writeFileSync(new URL('./routes.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
else assert.deepEqual(report,read('./routes.json'))
console.log('Commission and registry controls passed.',checks.filter(x=>x.result==='match').length,'of',checks.length,'additional probes matched')
console.log(checks.filter(x=>x.result!=='match'),earlier)
