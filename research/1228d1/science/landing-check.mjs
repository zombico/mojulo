import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {bridgePair,carryPair} from './landing.mjs'

function cli(args,input) {
  const child = spawnSync(process.execPath,[fileURLToPath(new URL('compare.mjs',import.meta.url)),...args],
    {input:JSON.stringify(input),encoding:'utf8'})
  if (child.error) throw child.error
  return child
}
function checked(args,input) {
  const result=cli(args,input)
  assert.equal(result.status,0,result.stderr)
  return JSON.parse(result.stdout)
}
for (const name of ['dam','light','step','carry','bridge','relay','door','vault']) {
  const pair=checked([name])
  assert.deepEqual(checked(['replay'],pair),pair)
  const changed=structuredClone(pair)
  changed.trial.result={}
  assert.match(cli(['replay'],changed).stderr,/Changed evidence/)
  assert.match(cli(['replay'],{...pair,revision:'unknown'}).stderr,/No instrument registered/)
}
const carry=carryPair()
assert.deepEqual([carry.reference.result.water,carry.trial.result.water],[248,318])
for (const [mass,x,expected] of [[185,0,'hold'],[186,0,'overload'],[200,0,'overload'],
  [200,-0.21,'overload'],[200,-0.22,'hold']]) {
  const pair=checked(['bridge',String(mass),String(x)])
  assert.deepEqual(pair,bridgePair(mass,x))
  assert.deepEqual(checked(['replay'],pair),pair)
  const a=pair.reference.result,b=pair.trial.result
  assert.equal(a.mode,expected)
  assert.equal(b.mode,'hold')
  assert.deepEqual([a.cost,b.cost,a.cart,b.cart],[2,2,0,2.4])
  // Independent static moment balance for the two-seat case.
  const reserve=48000-9.81*(9600/2+mass*(3+x)/6)
  assert.ok(Math.abs(a.eastReserve-reserve)<1e-8)
}
for(const values of [['-1'],['NaN'],['10001'],['200','5.13'],['200','0','extra']])
  assert.notEqual(cli(['bridge',...values]).status,0)
console.log('Eight CLI replays, changed evidence and unknown revisions, receiver counts, bridge thresholds and invalid inputs passed.')
for (const file of ['earlier-sundial','centre']) {
  const fixture=fileURLToPath(new URL('../landing/'+file+'.json',import.meta.url))
  const pair=checked(['replay',fixture])
  assert.deepEqual(pair,file==='centre'?bridgePair():carry)
}
for(const [time,sign] of [[3.4,0],[4.5,-1],[6.5,1]]){
  const {reference:a,trial:b}=checked(['vault',String(time)])
  assert.equal(Math.sign(b.result.transmission-a.result.transmission),sign)
  for(const {result:r} of [a,b])assert.equal(r.hall+r.waiting+r.duct+r.east+r.west,4096)
}
for(const params of [['vault','10'],['vault','1','-1'],['relay','3'],['door','4'],['door','NaN']])
  assert.notEqual(cli(params).status,0)
console.log('Two original records and three times across the shutter reversal passed.')
