import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import houses from './dormancy/world.js'

const local=name=>new URL(name,import.meta.url)
const temp=mkdtempSync(join(tmpdir(),'mojulo-1228b-'))
try {
  for(const script of ['sand/model.mjs','contact/run.mjs'])
    execFileSync(process.execPath,[fileURLToPath(local(script))],{cwd:temp,stdio:'inherit'})
}finally{rmSync(temp,{recursive:true,force:true})}

const {conditions,make,valid,limit,render}=houses
let count=0
for(let x=0;x<320;x++)for(let z=0;z<313;z++)if(valid(x,z))count++
assert.equal(count,100000)
for (const [moment,eyes] of [[0,[0]],[22,[0,3]]]){
  const s=conditions(moment),w=make(s),pool=new Map()
  for(const eye of eyes){
    const view=render(w,s,eye,pool)
    const reference=render(w,s,eye,new Map(),true,Infinity)
    assert.ok(view.gas<=limit)
    assert.ok(view.requests.size<reference.requests.size)
    assert.deepEqual(view.pix,reference.pix)
  }
}
console.log('PASS three dormant city samples, shared pool and late observer')

// Check the recorded page ledgers separately from live rendering.
const read=path=>readFileSync(local(path),'utf8').trim().split(/\r?\n/)
for (const [series,ledger,trace,shots] of [
  ['earth-05','frames','decisions',120],['earth-06','audit','states',168]
]){
  const [header,...rows]=read(series+'/reference/'+ledger+'.csv')
  const fields=header.split(',')
  const states=gunzipSync(readFileSync(local(series+'/reference/'+trace+'.txt.gz'))).toString().trim().split(/\r?\n/)
  assert.equal(rows.length,6*shots)
  assert.equal(states.length,rows.length)
  for(const [i,row] of rows.entries()){
    const v=row.split(',').map(Number)
    const field=k=>v[fields.indexOf(k)]
    assert.equal(field('site'),Math.floor(i/shots)+1)
    assert.equal(field('frame'),i%shots)
    assert.equal(states[i].length,576)
    let asked=0,spent=0
    const counts=[0,0,0]
    for(const digit of states[i]){
      assert.ok(series==='earth-05'?/^[012]$/.test(digit):/^[0-5]$/.test(digit))
      asked+=Number(digit)>=3?1:0
      spent+=Number(digit)%3
      counts[Number(digit)%3]++
    }
    if(series==='earth-05'){
      assert.equal(spent,576)
      assert.equal(spent,field('pages'))
      assert.deepEqual(counts,['dormant','shading','geometry'].map(field))
    }else{
      assert.equal(asked,field('asked'))
      assert.equal(spent,field('render'))
      assert.equal(576+asked/4+field('tracking')+spent,1296)
      if(i%shots===0)assert.equal(asked,576)
    }
  }
  console.log('PASS recorded',series,rows.length,'frame budgets')
}
