// Automatic regression for an inherited comparison. This has access to the task logic.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const command=fileURLToPath(new URL('../science/compare.mjs',import.meta.url))
const calls=[]
function compare(...args){
  calls.push(args)
  assert.ok(calls.length<=8)
  return JSON.parse(execFileSync(process.execPath,[command,...args],{encoding:'utf8'}))
}
function decide(pair,arrival=false) {
  const options=[pair.reference,pair.trial].filter(({result:r})=>
    r.cost<=2 && r.mode==='hold' && (!arrival || r.cart>=2.4))
  return options.find(row=>row.input.plan==='lock')?.input.plan??options[0]?.input.plan??'neither'
}
const centre=compare('replay',fileURLToPath(new URL('centre.json',import.meta.url)))
const west=[-.21,-.22].map(x=>compare('bridge',centre.reference.input.mass,x))
const [near,far]=west
const [a,b]=west.map(pair=>pair.reference.result.eastReserve)
assert.ok(a<0&&b>0)
const switchCM=21-a/(b-a)
assert.ok(switchCM>21.10&&switchCM<21.11)
assert.deepEqual([centre,near,far].map(p=>decide(p)),['shore','shore','lock'])
assert.ok(west.every(p=>p.trial.result.mode==='hold'))
assert.equal(decide(far,true),'shore')
const file=process.argv[2]
if(file)writeFileSync(file,JSON.stringify(far,null,2)+'\n')
const replayed=compare('replay',file||fileURLToPath(new URL('west.json',import.meta.url)))
assert.deepEqual(replayed,far)
console.log('Crossing regression', {calls:calls.length,switchCM,centre:decide(centre),
  at21:decide(near),at22:decide(far),mustArrive:decide(far,true)})
