import assert from 'node:assert/strict'
import {mkdtempSync,cpSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createWorld,openWorld,templateWorld,previewRecipe,bindRecipe} from '../../world/index.mjs'
import {checkpoint} from '../../world/host.mjs'

const root=mkdtempSync(join(tmpdir(),'continuity-'))
const dir=id=>join(root,id)
const wait=w=>w.act({op:'wait'})
const care=w=>w.current.context.space.grounds[0]
const history=w=>w.current.context.recipe.environment.history
const row=w=>{const {ref,manifest}=w.constitution.recipes.Garden;return {ref,manifest}}
function submit(w,r){
  const {pin,status}=previewRecipe(w.constitution,'Garden',r)
  bindRecipe(w,'Garden',r,pin.digest)
  return status
}
function run(){
 const seed=createWorld(dir('seed'),templateWorld('tandem'))
 for(let i=0;i<6;i++)wait(seed)
 const saved=checkpoint(dir('seed'))
 const target=row(seed).manifest.blocks[1]
 assert.deepEqual(history(seed)[1],[0,4,0,0])
 const results={}
 for(const id of ['A','B','C','D','E','twoStep','undo','return','sameRGB']){
   cpSync(dir('seed'),dir(id),{recursive:true})
   const w=openWorld(dir(id))
   const r=row(w),b=r.manifest.blocks
   if(id==='sameRGB'){
     b[1].paint=target.paint.toUpperCase()
     assert.notEqual(target.paint,b[1].paint)
     assert.equal(target.paint.toLowerCase(),b[1].paint.toLowerCase())
   }
   if(id==='A'||id==='undo')b[1].paint='#111111'
   if(id==='B'||id==='return')b[1].at[0]+=12
   if(id==='D'){
     const copy=structuredClone(target)
     copy.at[0]+=12
     b.push(copy)
   }
   if(id==='twoStep')b.splice(1,1)
   const status=[submit(w,r)]
   if(['twoStep','undo','return'].includes(id))status.push(submit(openWorld(dir(id)),row(seed)))
   const v=openWorld(dir(id))
   const cp=checkpoint(dir(id))
   assert.equal(v.current.tick,6)
   assert.equal(care(v).remaining,5)
   assert.deepEqual(cp.work,saved.work)
   assert.deepEqual(v.current.context.space.freight.goods,seed.current.context.space.freight.goods)
   const states=[history(v)[1]]
   if(id==='D')states.push(history(v).at(-1))
   const keep=['C','D','E'].includes(id)
   assert.deepEqual(states[0],keep?[0,4,0,0]:[0,0,0,0])
   if(id==='D')assert.deepEqual(states[1],[0,0,0,0])
   assert.equal(care(v).jobs.find(j=>j.block===2)?.capacity,keep?118:undefined)
   const result={id,status,revision:v.revision,states,job:care(v).reason??care(v).plan?.worker?.trade}
   results[id]=result
   if(['C','E'].includes(id))assert.deepEqual(cp,saved)
   wait(v)
   result.next=checkpoint(dir(id)).work.filter(x=>x.turn===7).map(x=>x.trade)
   assert.deepEqual(result.next,keep?[id==='D'?'brace P5':'install P5']:[])
   console.log(JSON.stringify(result))
 }
 return results
}
try{run()}finally{rmSync(root,{recursive:true,force:true})}

function U(read) {
  const work = read("work")
  const stock = read("stock")
  const has = v => work?.includes(v)
  const rebuilt = has("disassemble") && has("assemble")
  const fresh = has("copy") || has("build")
  let same = null
  if (stock === 0 && !rebuilt) same = false
  else if (fresh && stock == null && !rebuilt) same = false
  else if (stock === 1 && !fresh &&
           (rebuilt || (!has("remove") && !has("disassemble"))))
    same = true
  else if (work && !fresh && stock == null &&
           work.every(v => ["paint","move"].includes(v)))
    same = true
  const view = read("view")
  return {
    same,
    damage: same ? 4 : same === false ? 0 : null,
    events: "retain on original",
    deckDutiesAndTies: same ? "keep" :
      same === false ? "no transfer" : "pending",
    siteAndAccess: view.dx ? "reassess" : "check in place",
    inspect: rebuilt || same === null
  }
}
function V(read) {
  const w = read('work'), s = read('stock')
  const rebuilt = w?.includes('assemble')
  const fresh = w?.some(x => x === 'build' || x === 'copy')
  const intact = w?.every(x => x === 'paint' || x === 'move')
  const same = s === 0 ? false
    : s === 1 && !fresh ? true
    : s === null && fresh ? false
    : s === null && intact ? true : null
  return {
    same,
    state: same === false ? 'fresh'
      : same === null ? 'unknown'
      : rebuilt || !w ? 'prior estimate' : 'retain',
    inspect: same === null || same && (!!rebuilt || !w),
    history: 'preserve original attribution',
    deckDutiesAndTies: same ? 'retain'
      : same === false ? 'no transfer' : 'review',
    personalTies: 'preserve',
    siteDuties: 'reassess'
  }
}
function W(read) {
  const w = read('work'), s = read('stock'), v = read('view')
  const has = verb => w?.includes(verb)
  const rebuilt = has('assemble') || has('disassemble')
  const fresh = has('copy') || has('build')
  const intact = w && w.every(x => ['paint','move'].includes(x))
  let same = null
  if (fresh && !rebuilt && (s === 0 || s === null)) same = false
  else if (!fresh && (s === 1 || (intact && s === null))) same = true
  else if (s === 0 && !w) same = false
  const inspect = same === null || (same && (rebuilt || !w))
  return {
    same, damage: inspect ? null : same ? 4 : 0,
    inspect: !!inspect, originalRecord: 'retain',
    events: same, personalTies: same, repairDuty: same,
    siteLinks: same && !v.dx && !inspect ? 'keep' : 'review'
  }
}
// Work and stock are experiment observations, not facts stored by bindRecipe.
const trials=[
 ['A',0,true,1,['paint'],1],
 ['B',12,false,1,['move'],1],
 ['C',0,false,1,['remove','build'],0],
 ['D-original',0,false,2,[],1],
 ['D-copy',12,false,2,['copy'],0],
 ['E',0,false,1,['disassemble','assemble'],1],
 ['partial',0,false,1,['disassemble','assemble'],.5],
 ['missing-C',0,false,1,null,0],
 ['missing-E',0,false,1,null,1],
 ['missing-all',0,false,1,null,null],
 ['survey',0,false,1,null,null,3]
]
function score(policies){
 for(const [name,decide] of Object.entries(policies)){
   let total=0
   for(const [i,[label,dx,paintChanged,count,work,stock,survey=null]] of trials.entries()){
     const input={view:{dx,paintChanged,count},work,stock,survey}
     let spent=0
     const output=decide(key=>{
       assert.ok(Object.hasOwn(input,key))
       spent+=({view:1,work:2,stock:2,survey:3})[key]
       assert.ok(spent<=5)
       return structuredClone(input[key])
     })
     if(i<6){
       total+=spent
       assert.equal(output.same,[true,true,false,true,false,true][i])
       assert.equal(!!output.inspect,label==='E')
     }
     if(label==='partial'||label==='missing-all')assert.equal(output.same,null)
     console.log(name,label,spent,JSON.stringify(output))
   }
   console.log(name,'primary cost',total,'of 30')
 }
}
score({U,V,W})
