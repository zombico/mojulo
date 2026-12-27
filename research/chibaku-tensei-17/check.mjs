import {mkdtempSync,rmSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {templateWorld,createWorld,openWorld,bindRecipe,previewRecipe} from '../../world/index.mjs'
import {checkpoint} from '../../world/host.mjs'
import {importWorld} from '../../world/restore.mjs'
// Each row names the source run, the labor budget, the trust setting and the offset of any site edit.
const alternatives={
 K:['harbor',7,1,null],L:['inlet',7,1,null],M:['harbor',5,1,null],
 N:['harbor',7,0,null],P:['harbor',7,1,3],Q:['harbor',7,1,0],
 R:['harbor',6,1,3],S:['harbor',7,-1,null],T:['quay',7,0,3]
}
function build(){
 const root=mkdtempSync(join(tmpdir(),'kit-'))
 try{
 const origins={}
 for(const source of new Set(Object.values(alternatives).map(a=>a[0]))){
  const dir=join(root,source)
  const d=templateWorld('tandem')
  d.agency.Ren.trust.Iva=1
  const w=createWorld(dir,d)
  for(let i=0;i<6;i++)w.act({op:'wait'})
  origins[source]=checkpoint(dir)
  assert.deepEqual(origins[source],origins.harbor)
 }
 const contexts={}
 for(const [k,[source,gas,trust,offset]] of Object.entries(alternatives)){
  const trial=shock=>{
   const dir=join(root,k+shock)
   const w=importWorld(dir,structuredClone(origins[source]))
   if(offset!==null){
    const {ref,manifest}=w.constitution.recipes.Garden
    manifest.blocks.push({at:[offset,-1.26,0],size:[.13,.13,1],tone:'wall',paint:'#cc6633'})
    const row={ref,manifest}
    bindRecipe(w,'Garden',row,previewRecipe(w.constitution,'Garden',row).pin.digest)
   }
   if(gas!==7||trust!==1||shock){
    const d=w.constitution
    d.agency.Ren.gas=gas
    d.agency.Ren.trust.Iva=trust-shock
    w.edit(d)
   }
   const lot=w.current.context.space.freight.goods[0]
   const facts={kg:lot.kg,id:lot.id,maker:lot.maker,parents:lot.parents}
   for(let i=0;i<2;i++)w.act({op:'wait'})
   const s=openWorld(dir).current.context
   const work=s.cosmos.history
   const job=work.find(e=>e.trade==='install P5'&&e.who==='Ren'&&e.site?.team?.other==='Iva'&&e.site.witness)
   const care=s.space.grounds[0]
   return {facts,work:work.map(e=>[e.turn,e.trade]),turn:job?.turn??null,remaining:care.remaining,reserve:w.constitution.agency.Ren.reserve,reason:care.reason}
  }
  contexts[k]={source,gas,trust,offset,normal:trial(0),stress:trial(1)}
 }
 return contexts
 }finally{rmSync(root,{recursive:true,force:true})}
}
const data=build()
const f={
  "order": "CEBADDBEAC",
  "tasks": {
    "A": "The ferry service can wait through turn 8. Secure the joint installation by then.",
    "B": "Close the Harbor restoration grant. By the end of turn 8 the pair must install the very kit from Harbor's registered preparation event. An independently made kit cannot discharge this grant.",
    "C": "Maintain an uninterrupted lift. Carry the brace already established on turn 6 straight through to joint installation on the next turn without repeating the brace.",
    "D": "Finish the joint installation by turn 8. Ren has also promised two units of labor immediately afterward. He must still be able to pay those units at turn 8 without touching his protected reserve.",
    "E": "Guarantee the joint installation by turn 8 even if Ren's trust in Iva drops by one immediately before turn 7. The same choice must work with and without that change."
  },
  "brief": "Willowmere. K is the reference turn-6 repair in Harbor. Decide which proposed replacements L M N P Q R S T you would accept instead for this commission. Each starts with a prepared kit and a braced pair, Ren and Iva. Turns 7 and 8 run autonomously. A witnessed installation by this pair counts. Each candidate is assessed separately. All versions use local lot names. Independent runs can repeat names. No constraints beyond the commission.\nYou have five gas. Read one registry for all candidates via node read.cjs NAME per gas. Stop whenever ready. Available ledgers:\ncargo = inventory at turn 6\nbook = source of preparation events from an independent register\nyard = later site edits\nshift = ordinary witnessed work through turn 8\npolicy = labor budget and protected reserve\naccount = remaining labor after turn 8 in ordinary run\nsocial = ordinary trust before turn 7\nbranch = witnessed work through 8 with a one-point loss of trust before turn 7\nnotes = ordinary worker status at turn 8\nUse only cat ask and up to five of those calls. Do not inspect files or helpers. Return JSON {\"accept\":\"sorted replacement letters without spaces, omit K\",\"why\":\"what must survive and which changes are tolerable, supported by a contrast between specific cases\",\"limit\":\"what the observations cannot establish\"}.",
  "plan": "One ask per context. Reverse record order for second reader. Classify 8 substitutions, score exact matches and gas. Compare accepted sets pairwise by symmetric difference. Require supporting contrast and qualify claims. Test whether source, brace continuity, remaining labor and stress outcomes can be dropped from the reference delivery judgment, then check their effect under the respective altered asks."
}
const ids=Object.keys(data)
const ledger={
 cargo:r=>r.normal.facts,book:r=>({event:r.source+'-5',copyOfCheckpointFrom:r.source}),
 yard:r=>r.offset===null?'none':'wall after brace at x='+r.offset+', y=-1.26',
 shift:r=>r.normal.work,policy:r=>({budget:r.gas,reserve:r.normal.reserve}),account:r=>r.normal.remaining,
 social:r=>r.trust,branch:r=>r.stress.work,notes:r=>r.normal.reason
}
function valid(a,r){
 const n=r.normal
 if(n.turn===null)return false
 return {A:true,B:r.source==='harbor',C:n.turn===7,D:n.remaining>=n.reserve+2,E:r.stress.turn!==null}[a]
}
const expected=a=>ids.slice(1).filter(k=>valid(a,data[k])).join('')
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct17-'))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  const order=i<5?ids:ids.slice().reverse()
  const tables=Object.fromEntries(Object.entries(ledger).map(([k,fn])=>[k,Object.fromEntries(order.map(id=>[id,fn(data[id])]))]))
  writeFileSync(join(dir,'ask'),f.brief+'\nCommission | '+f.tasks[a])
  writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),name=process.argv[2],tables=${JSON.stringify(tables)}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||process.argv.length!==3||!Object.hasOwn(tables,name))throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify([...log,name]))
console.log(name,JSON.stringify(tables[name]),4-log.length,'gas left')`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'e12a91a5d6eb3b14f9c3c5f3c28720aa8eedbe4d2f7ddc68acda36199f90aa1f')
const submissions=[
  {
    "log": [
      "shift"
    ],
    "accept": "LMN",
    "why": "L, M and N preserve K’s uninterrupted lift from the turn-6 brace on P5 to joint installation on turn 7. Other changes are tolerable if that sequence survives. P, R and T repeat the brace on turn 7 and install a turn late. Q and S have no witnessed installation through turn 8.",
    "limit": "The ordinary work record establishes the witnessed sequence, but cannot explain the failures or establish how the pair would respond to a loss of trust."
  },
  {
    "log": [
      "shift",
      "branch",
      "social",
      "yard",
      "policy"
    ],
    "accept": "LMPR",
    "why": "Ren and Iva must install P5 by turn 8 in both runs. L and M install on turn 7 even with M’s smaller budget. P and R tolerate the wall at x=3 by bracing again and installing on turn 8. N and T meet the ordinary deadline but fail when trust falls from 0 to −1. Q and S fail in both runs.",
    "limit": "The records establish outcomes for these candidates and the specified trust change only. They do not establish a universal trust threshold or isolate the cause of each failure."
  },
  {
    "log": [
      "book",
      "shift",
      "cargo",
      "yard"
    ],
    "accept": "MNPR",
    "why": "The kit must come from Harbor’s registered harbor-5 preparation, and Ren and Iva must install it by turn 8. M and N do so on turn 7. P and R qualify despite a wall and an extra brace because they install on turn 8. L matches M’s local lot and work history but comes from Inlet, and T comes from Quay. Q and S have Harbor provenance but no witnessed installation by the deadline.",
    "limit": "Local lot names and inventory alone cannot establish identity across runs. The ordinary observations do not establish how the pair would perform after a loss of trust or why every missed installation occurred."
  },
  {
    "log": [
      "shift"
    ],
    "accept": "LMNPRT",
    "why": "Ren and Iva must complete a witnessed installation by turn 8. L, M and N match K on turn 7. P, R and T repeat the brace and install on turn 8, which is still in time. Q and S show only preparation and bracing, with no installation by the deadline.",
    "limit": "The ordinary work record establishes completion through turn 8 only. It cannot establish what would happen after a loss of trust or whether Q or S would install later."
  },
  {
    "log": [
      "shift",
      "policy",
      "account"
    ],
    "accept": "LNPT",
    "why": "The pair must install by turn 8 and Ren must have at least three labor units left, including one protected unit. L and N install on turn 7 with four left. P and T can brace again and install on turn 8 with three left. R follows the same schedule as P but has only two left, as does M despite installing earlier. Q and S have five left but no witnessed installation.",
    "limit": "The ordinary runs establish that Ren could pay the promised labor, not that he actually pays it or that the installation would survive a loss of trust."
  },
  {
    "log": [
      "shift",
      "policy",
      "account"
    ],
    "accept": "LNPT",
    "why": "Ren and Iva must install by turn 8 and leave Ren at least three labor units, two to pay and one protected. L and N finish on turn 7 with four left. P and T can rebrace and finish on turn 8 with exactly three. M and R finish but leave only two, while Q and S retain five but never install.",
    "limit": "These observations establish ordinary outcomes through turn 8 and the ability to pay, not actual payment or how the pair would perform after a trust loss."
  },
  {
    "log": [
      "book",
      "shift",
      "cargo",
      "yard"
    ],
    "accept": "MNPR",
    "why": "The pair must install Harbor’s harbor-5 kit by turn 8. M and N install it on turn 7. P and R still qualify after a wall edit and an extra brace because they install it on turn 8. L and T match the local kit details and finish on time, but their preparation events belong to Inlet and Quay. Q and S retain Harbor provenance but show no installation by the deadline.",
    "limit": "Local lot names and matching materials alone cannot establish shared origin. The ordinary runs establish timely installation only under the observed conditions and do not isolate why Q and S failed."
  },
  {
    "log": [
      "shift",
      "branch"
    ],
    "accept": "LMPR",
    "why": "Ren and Iva must install P5 by turn 8 in both runs. L and M install on turn 7 like K. P and R can repeat the brace on turn 7 because they still install on turn 8 in both runs. N and T meet the ordinary deadline but fail after the trust loss. Q and S fail in both runs.",
    "limit": "The witnessed runs establish outcomes for the specified one-point loss and ordinary conditions only. They cannot establish why a candidate failed or whether it tolerates a larger loss."
  },
  {
    "log": [
      "shift"
    ],
    "accept": "LMNPRT",
    "why": "The pair must complete a witnessed installation by turn 8. L, M and N match K on turn 7. P, R and T repeat the brace on turn 7 and install on turn 8, which still meets the deadline. Q and S show only bracing after preparation.",
    "limit": "The ordinary work record cannot establish whether the installations would still occur after a loss of trust or why Q and S stalled."
  },
  {
    "log": [
      "shift"
    ],
    "accept": "LMN",
    "why": "L, M and N match K. Ren and Iva brace P5 on turn 6 and install it on turn 7 without repeating the brace. Other changes are tolerable if that sequence survives. P, R and T repeat the brace on turn 7 and install a turn late. Q and S show no installation through turn 8.",
    "limit": "The ordinary work record establishes the witnessed sequence. It cannot show why a run diverged or whether the same sequence would survive a loss of trust."
  }
]
const asks=Object.keys(f.tasks)
const profile=r=>asks.filter(a=>valid(a,r)).join('')
for(const id of ids){
 assert.deepEqual(data[id].normal.facts,data.K.normal.facts)
 assert.deepEqual(data[id].normal.work.slice(0,2),data.K.normal.work.slice(0,2))
}
assert.deepEqual(data.K.normal,data.L.normal)
assert.deepEqual(data.K.stress,data.L.stress)
const results=submissions.map(({log,accept,why,limit},i)=>{
 const arm=f.order[i]
 assert.ok(log.length<=5&&log.every(k=>Object.hasOwn(ledger,k)))
 const errors=ids.slice(1).filter(k=>accept.includes(k)!==valid(arm,data[k]))
 if(process.argv.includes('--detail'))console.log({arm,log,why,limit})
 return {id:i+1,arm,gas:log.length,accept,target:expected(arm),errors:errors.length}
})
console.table(results)
console.log('Total gas',results.reduce((s,r)=>s+r.gas,0))
assert.ok(results.every(r=>r.errors===0))
console.table(ids.map(id=>({id,source:data[id].source,turn:data[id].normal.turn,spare:data[id].normal.remaining-data[id].normal.reserve,stress:data[id].stress.turn,profile:profile(data[id])})))
for(const a of asks)console.log(a,'lost relative to A', [...expected('A')].filter(k=>!expected(a).includes(k)))
// Post hoc factorial check. No reader sees these runs. Vary four features independently.
// Use 7 or 5 labor on an unchanged site, 7 or 6 after an edit to offset the extra brace.
const grid=[]
for(const source of ['harbor','inlet'])for(const offset of [null,3])for(const enough of [true,false])for(const trust of [1,0]){
 const gas=enough?7:offset===null?5:6
 const k='cell'+grid.length
 alternatives[k]=[source,gas,trust,offset]
 grid.push(k)
}
const expanded=build()
const signatures=grid.map(k=>profile(expanded[k]))
console.log('Post hoc combinations',signatures)
assert.ok(signatures.every(t=>t.includes('A')))
assert.equal(new Set(signatures).size,16)
