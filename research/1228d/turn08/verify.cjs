const fs=require('fs'),assert=require('node:assert/strict'),data=require('./results.json'),worlds=require('./worlds.json')
const {original,classes,code,keyOf,trial,operate,mapping,supply,versions}=Function('worlds',fs.readFileSync('engine.js','utf8')+';return {original,classes,code,keyOf,trial,operate,mapping,supply,versions}')(worlds)
const ids=new Set(data.layouts.map(x=>x.join()))
assert.equal(ids.size,32)
let orders=0,jobs=0,patterns={}
for(const [i,n] of data.names.entries()){
 const source=fs.readFileSync('agents/'+n+'.js','utf8')
 assert(source.length<4500)
 const op=Function(source+';return work')()
 for(let h=0;h<6;h++){
  const [one,long]=data.stats[i][h]
  for(let s of [one,long]){
   assert.equal(s.errors,0)
   assert.equal(s.perfect,256)
   assert.equal(s.possible,s.delivered)
   assert.equal(s.loss,0)
   assert.equal(s.new+s.stock+s.hold,256)
   orders+=s.n;jobs+=s.possible
  }
  assert.equal(one.hold,256)
  if(i!==2)assert.equal(long.total,long.minAll)
  else assert.equal(long.total,long.ro)
  for(const l of data.layouts){
   let a=mapping(l,h)
   for(let t of a){
    const r=trial(op,a,t,8)
    assert(r.ok&&r.gas<=6&&r.batches.every(z=>z.gas<=6&&z.ok))
    const novel=h===4&&[5,12].includes(t)&&i!==2
    assert.equal(r.extra,novel?16:0)
    if(novel){
     let k=r.next[2]
     patterns[k]??={target:t,n:0,distinct:worlds.map(w=>classes(w.jobs.map(j=>j.t),r.next).length)}
     assert.equal(patterns[k].target,t)
     patterns[k].n++
    }else if([3,5].includes(h)&&i!==2){
      assert.deepEqual(r.next,[keyOf(3),original[1],original[2]])
    }else assert.deepEqual(r.next,original)
   }
  }
 }
}
assert.equal(orders,12288);assert.equal(jobs,61440)
console.log({orders,jobs,patterns:JSON.stringify(patterns)})
const b=require('./bridge.json'),u=require('./inheritance.json')
assert.equal(b.checked,3072)
for(let t=0;t<16;t++)assert.equal((keyOf(3)^keyOf(9))>>t&1,keyOf(10)>>t&1)
for(const v of u.variants)for(let s of v.scores){
 assert.equal(s.correct,256);assert.equal(s.full,v.m===3||s.name==='east'?0:64)
 assert.equal(s.new,s.full)
}
assert(u.counterfactual.every(x=>x.n===x.matchNorth))
console.log('Verified main results, transfer and the separate paired replay.')
