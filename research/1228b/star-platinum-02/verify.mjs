import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mask,table,score,frontier} from '../star-platinum-01/frontier.mjs'
import {alphabet,trials,codes,brief,signal,links,validate} from './sky.mjs'
import {raw,rows,csv,cohort,summary} from './measure.mjs'
import {controls,direct,pairs} from './compare.mjs'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
for(const code of codes)assert.equal([...code].sort().join(''),alphabet)
assert.equal(new Set(trials.map(t=>t.id)).size,14)
assert.throws(()=>cohort(raw.slice(1)))
assert.throws(()=>cohort([...raw.slice(1),raw[1]]))
for(const bad of [{six:'AABCDE'},{six:'ABCDEX'},{five:'ABCDEF'},{map:'A,B,C,D,E,F'},{choice:'WAIT'}])
  assert.throws(()=>validate(trials[0],{...raw[0],...bad}))

// Verify actual influence independently by flipping one fact at a time in 01.
// Irrelevant terms in future authoring must not silently inflate survey counts.
for(const d of 'RVPS'){
  const truths=table(d)
  for(let i=0;i<12;i++){
    let changed=0
    for(let w=0;w<4096;w++)changed|=truths[w]^truths[w^(1<<i)]
    for(const [j,row] of links(d).entries())
      assert.equal(Boolean(changed&(1<<j)),row.includes(alphabet[i]))
  }
}
for(const t of trials){
  assert.equal(brief(t,true).includes('Construct a tentative'),false)
  for(const b of [brief(t),brief(t,true)]){
    assert.ok(!b.includes(signal(t)))
    assert.ok(!b.includes('AB C'))
  }
}
for(const r of [...rows,...direct]){
  assert.ok(r.free<=r.best6&&r.hint<=r.best5)
  assert.equal(r.net,r.surveyChange-r.marginal6)
  assert.equal(r.chosen,score(r.node,mask(r.choice==='BUY'?r.five:r.six)))
  assert.equal(r.six.length,6)
  assert.equal(r.five.length,5)
}
assert.equal(csv(rows),read('results.csv'))
assert.equal(csv(summary()),read('summary.csv'))
assert.equal(csv(pairs()),read('pairs.csv'))
assert.equal(csv(summary(direct)),read('direct-summary.csv'))
assert.deepEqual(summary().map(s=>s.chosen),[2.65625,4.546875,5.390625])
assert.equal(rows.filter(r=>r.exactRows===0&&r.free===r.best6).length,2)
assert.equal([...rows,...direct].filter(r=>r.net>0).length,3)
for(const node of new Set(trials.map(t=>t.node))){
  const same=[...rows,...direct].filter(r=>r.node===node)
  assert.equal(same.length,4)
  assert.equal(new Set(same.map(r=>mask(r.five))).size,1)
}
assert.equal(score('V',mask('DEFGH')),4.875)
assert.equal(frontier('V',5).top,5.0625)

// The first submission is binding. A local operator cannot overwrite it by
// submitting again or switching modes through the CLI.
const root=mkdtempSync(join(tmpdir(),'uncharted-'))
try{
  for(const [file,r] of [['sky',raw[0]],['direct',controls[0]]]){
    const dir=join(root,file)
    const run=(...args)=>spawnSync(process.execPath,[
      fileURLToPath(new URL(file+'.mjs',import.meta.url)),dir,...args
    ],{encoding:'utf8'})
    const lock=['lock',r.choice,r.six,...(r.map?[r.map]:[])]
    assert.equal(run('init',r.id).status,0)
    assert.equal(run('brief').stdout,brief(trials[0],file==='direct'))
    assert.notEqual(run('finish',r.five).status,0)
    assert.equal(run(...lock).stdout.trim(),signal(trials[0]))
    assert.notEqual(run(...lock).status,0)
    assert.equal(run('finish',r.five).status,0)
    assert.notEqual(run('finish',r.five).status,0)
    assert.deepEqual(JSON.parse(readFileSync(join(dir,'result.json'))),r)
  }
}finally{rmSync(root,{recursive:true,force:true})}
console.log('PASS 28 planners, 56 alternative plans, influence, costs, labels and decision locks')
