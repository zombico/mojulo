import assert from 'node:assert/strict'
import {isDeepStrictEqual as eq} from 'node:util'
import {mkdtempSync,cpSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createWorld,openWorld,templateWorld,previewRecipe,bindRecipe} from '../../world/index.mjs'
import {checkpoint} from '../../world/host.mjs'

const wall=(x,y)=>b=>b.push({at:[x,y,0],size:[.13,.13,1],tone:'wall',paint:'#cc6633'})
const recipe=fn=>d=>{fn(d.recipes.Garden.manifest.blocks)}
const cases={
 A:recipe(b=>b[0].paint='#998879'),
 B:recipe(b=>b.at(-1).at[0]++),
 C:recipe(wall(0,-1.26)),
 D:recipe(b=>b[0].at[0]+=10),
 E:d=>d.cosmos.freight.Cedar.kg=99,
 capability:d=>d.capabilities.push('sing'),
 trust:d=>d.agency.Ren.trust.Iva=-1,
 watch:d=>d.time.duties.Watch=['Ren'],
 clear:recipe(wall(4,-1.26)),
 partner:recipe(wall(-.65,-1.26)),
 target:recipe(b=>b[1].at[0]+=.1),
 repaintTarget:recipe(b=>b[1].paint='#111111'),
 mixed:d=>{d.agency.Ren.trust.Iva=-1;d.capabilities.push('sing')},
 lighter:d=>d.cosmos.freight.Cedar.kg=77,
 offset:recipe(b=>b[0].at[0]+=.1),
 unchanged:d=>{},
 widen:recipe(b=>b[0].size[0]+=.1)
}
function diff(a,b,path=''){
  if(eq(a,b))return []
  if(a && b && typeof a==='object' && typeof b==='object')
    return [...new Set([...Object.keys(a),...Object.keys(b)])].flatMap(k=>diff(a[k],b[k],path?path+'.'+k:k))
  return [{path,before:a,after:b}]
}
const root=mkdtempSync(join(tmpdir(),'concern-'))
const dir=id=>join(root,id)
const wait=w=>w.act({op:'wait'})
const care=w=>w.current.context.space.grounds[0]
const blocks=d=>d.recipes.Garden.manifest.blocks
const shape=({paint,...rest})=>rest
function run(){
 const seed=createWorld(dir('base'),templateWorld('tandem'))
 for(let i=0;i<6;i++)wait(seed)
 const saved=checkpoint(dir('base'))
 const old=saved.work.at(-1)
 assert.equal(old.trade,'brace P5')
 const rows=[]
 for(const [id,edit] of Object.entries(cases)){
   cpSync(dir('base'),dir(id),{recursive:true})
   const w=openWorld(dir(id)),d=w.constitution
   edit(d)
   const delta=diff(seed.constitution,d)
   let error
   try{
     if(!eq(blocks(seed.constitution),blocks(d))){
       const {ref,manifest}=d.recipes.Garden,row={ref,manifest}
       bindRecipe(w,'Garden',row,previewRecipe(d,'Garden',row).pin.digest)
     }else if(delta.length)w.edit(d)
   }catch(e){error=e.message}
   const v=openWorld(dir(id)),job=care(v)
   assert.equal(v.current.tick,6)
   assert.deepEqual(checkpoint(dir(id)).work,saved.work)
   if(error)assert.deepEqual(checkpoint(dir(id)),saved)
   assert.equal(job.remaining,5)
   if(id==='repaintTarget'){
     assert.deepEqual(seed.current.context.recipe.environment.history[1],[0,4,0,0])
     assert.deepEqual(v.current.context.recipe.environment.history[1],[0,0,0,0])
     assert.equal(checkpoint(dir(id)).land.length,saved.land.length-1)
     assert.equal(job.reason,'no outstanding work')
     cpSync(dir(id),dir('undo'),{recursive:true})
   }
   const worker=error?null:job.plan?.worker??null
   const sameSupport=[0,old.site.block-1].every(i=>eq(shape(blocks(d)[i]),shape(blocks(seed.constitution)[i])))
   const reference=Boolean(worker && ['brace P5','install P5'].includes(worker.trade) &&
     worker.site?.block===old.site.block && eq(worker.site.team,old.site.team) && sameSupport)
   const actual=worker?.trade==='install P5'
   if(!error){
     wait(v)
     const history=checkpoint(dir(id)).work
     assert.equal(history.at(-1).trade==='install P5',actual)
     assert.deepEqual(history.slice(0,2),saved.work)
   }
   const observed=error?'rejected: '+error:worker?.trade??job.reason
   console.log(id,observed,reference?'candidate':'hold')
   if(id==='repaintTarget'){
     const {ref,manifest}=seed.constitution.recipes.Garden
     const row={ref,manifest}
     const back=openWorld(dir('undo'))
     bindRecipe(back,'Garden',row,previewRecipe(back.constitution,'Garden',row).pin.digest)
     assert.equal(back.current.tick,6)
     assert.deepEqual(openWorld(dir('undo')).current.context.recipe.environment.history[1],[0,0,0,0])
     assert.equal(care(back).reason,'no outstanding work')
     console.log('restored',back.current.context.recipe.environment.history[1],care(back).reason)
   }
   rows.push({id,observed,reference,actual,inputs:{delta,old,accepted:!error,worker}})
 }
 const heavy=templateWorld('tandem')
 heavy.cosmos.freight.Cedar.kg=99
 const h=createWorld(dir('heavy'),heavy)
 for(let i=0;i<6;i++)wait(h)
 assert.match(care(h).reason,/101 kg exceeds combined 100 kg/)
 assert.equal(checkpoint(dir('heavy')).work.length,0)
 console.log('heavy',care(h).reason,care(h).remaining,checkpoint(dir('heavy')).work.length)
 return rows
}
// Reader policies transcribed with distinct function names.
function P(read) {
  const w = read('worker')
  if (!w?.site?.team || w.reason) return false
  const old = read('old')
  const id = old.trade.slice(6)
  return old.trade.startsWith('brace ') &&
    (w.trade === 'brace ' + id || w.trade === 'install ' + id) &&
    w.site.block === old.site.block &&
    JSON.stringify(w.site.team) === JSON.stringify(old.site.team)
}
function Q(read) {
  const w = read('worker')
  if (!w?.site?.team || w.reason) return false
  const old = read('old')
  if (!old?.trade?.startsWith('brace ') || !old.site?.team) return false
  return (w.trade === old.trade || w.trade === 'install ' + old.trade.slice(6)) &&
    w.site.block === old.site.block &&
    JSON.stringify(w.site.team) === JSON.stringify(old.site.team)
}
function S(read) {
  return read('accepted') && !read('delta').some(({path}) =>
    path === 'recipes.Garden.manifest' ||
    path.startsWith('recipes.Garden.manifest.')
  )
}
function S_alt(read) {
  const worker = read('worker')
  return worker?.trade === 'install P5' && worker.site?.witness === true
}
const prices={delta:1,old:1,accepted:1,worker:4}
function meter(decide,inputs){
  let gas=0
  const reuse=decide(key=>{
    assert.ok(Object.hasOwn(prices,key))
    gas+=prices[key]
    assert.ok(gas<=5)
    return structuredClone(inputs[key])
  })
  assert.equal(typeof reuse,'boolean')
  return {reuse,gas}
}
function scores(rows){
  assert.deepEqual(rows.filter(r=>r.reference).map(r=>r.id),['A','B','capability','clear','unchanged'])
  assert.deepEqual(rows.filter(r=>!r.inputs.accepted).map(r=>r.id),['D','E','lighter'])
  assert.deepEqual(rows.filter(r=>r.actual).map(r=>r.id),['capability','unchanged'])
  for(const [name,decide] of Object.entries({P,Q,S,S_alt})){
    const votes=rows.map(r=>({...r,...meter(decide,r.inputs)}))
    for(const sample of [votes.slice(0,5),votes.slice(5)]){
      const extra=sample.filter(r=>r.reuse&&!r.reference).map(r=>r.id)
      const missed=sample.filter(r=>!r.reuse&&r.reference).map(r=>r.id)
      console.log(name,sample[0].id==='A'?'commission':'probes','gas',sample.reduce((n,r)=>n+r.gas,0),'extra',extra,'missed',missed)
    }
  }
}
try{scores(run())}finally{rmSync(root,{recursive:true,force:true})}
