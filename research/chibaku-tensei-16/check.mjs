import {mkdtempSync,rmSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {templateWorld,createWorld} from '../../world/index.mjs'
const f={
  "order": "DAECBBCEDA",
  "brief": "Willowmere. Give a successor the fewest clauses that together predict exactly when Ren and Iva finish a witnessed JOINT installation on turn 7. The crew waits for autonomous work on turns 1–7 in the tandem runtime. Select from the shared catalog. All selected clauses must hold (empty accepts everything). Several clauses can overlap. Seek exact runtime agreement first, then fewest clauses. Generalize to unseen combinations and changed numeric settings. No outside evidence.\nInputs m kit kg, i Iva lift kg (Ren lifts 50), g Ren labor gas, r reserve, w Ren on Watch, t trust in Iva, x starting stock, c household capacity. Workflow may include preparation, bracing and installation. A solo installation does not count.\nUse only cat ask and node try.cjs LETTERS (sorted uppercase, use - for empty). A submission costs one observation gas. Ceiling five. Each response gives calibration miss count, first false positive and first false negative if any. No test feedback. The LAST executed submission is binding. Return JSON {\"set\":\"letters\",\"why\":\"brief reason, limits\"}.",
  "methods": {
    "A": "Direct. Compose your answer from the brief in one pass. Submit it once for measurement, no revision.",
    "B": "Build from empty. Submit - first, then only add one or more clauses per step. You may stop early.",
    "C": "Start with all letters. Then only delete one or more per step. You may stop early.",
    "D": "Revise in both directions. Begin with your own partial selection. Use feedback to add and remove clauses. Use both operations during the run, in either order, possibly together.",
    "E": "Revise in both directions. Start with a partial selection. Make exactly two submissions now, adding or removing one or more clauses. Name a retained clause justified by a runtime witness if available. A fresh successor gets the log, your retained clause and remaining three gas. Return JSON with set, why and lock (one letter in the second set or empty string if no witness)."
  },
  "cards": {
    "A": "m <= 100",
    "B": "x >= 2",
    "C": "g-r >= 3",
    "D": "t >= 0",
    "E": "m <= 50+i",
    "F": "x*2 >= c || t >= 1",
    "G": "!w",
    "H": "m > 50 || g-r < 6",
    "I": "g >= 4",
    "J": "x*2 >= c+2 || t >= 1",
    "K": "x >= 1",
    "L": "g-r >= 2",
    "M": "m > 50 || g-r < 4"
  },
  "plan": "Minimize clause count conditional on exact visible AND hidden decisions. Enumerate all subsets. Test irreducibility and ablate winners. Cost charged per feedback batch, no token accounting. Independent cold reconstruction per distinct final set."
}
const abc=Object.keys(f.cards).join('')
const base={m:80,i:50,g:7,r:1,w:false,t:0,x:6,c:6}
function run(s){
 const dir=mkdtempSync(join(tmpdir(),'joint-'))
 try{
 const d=templateWorld('tandem')
 d.cosmos.freight.Cedar.kg=s.m-2
 Object.assign(d.agency.Ren,{gas:s.g,reserve:s.r,trust:{Iva:s.t}})
 Object.assign(d.cosmos.households.Ren,{start:s.x,capacity:s.c})
 if(s.i===25)d.embodiment.initial.Iva='Injured'
 if(s.w)d.time.duties.Watch=['Ren']
 const w=createWorld(dir,d)
 for(let i=0;i<7;i++)w.act({op:'wait'})
 return w.current.context.cosmos.history.some(e=>e.turn===7&&e.trade.startsWith('install ')&&e.site?.team?.other==='Iva'&&e.who==='Ren'&&e.site.witness)
 }finally{rmSync(dir,{recursive:true,force:true})}
}
const train=[{},{w:true},{g:3},{m:101},{t:-1},{x:3},{m:30},{x:1,t:1},{i:25},{x:2,t:1},{g:4},{x:4},{m:75,i:25},{x:3,t:1},{g:5,r:3},{g:6,r:3},{x:2,t:0},{m:100},{m:30,g:4},{m:30,g:5},{m:30,g:6}]
const test=[]
for(const m of [45,75,76,96])for(const i of [25,50])for(const [g,r] of [[5,2],[4,2]])for(const [x,t] of [[4,0],[5,0],[2,1],[1,1],[6,-1]])test.push({m,i,g,r,x,t,c:8})
for(const w of [false,true])for(const [x,t] of [[5,0],[6,0],[3,1],[5,-1]])test.push({m:90,c:10,w,x,t,g:6,r:2})
const rows=[...train,...test].map(p=>({...base,...p})).map(s=>({s,y:run(s)}))
const functions=Object.fromEntries(Object.entries(f.cards).map(([k,v])=>[k,Function('{m,i,g,r,w,t,x,c}','return '+v)]))
const predict=(set,s)=>[...set].every(k=>functions[k](s))
const sets=Array.from({length:2**abc.length},(_,n)=>[...abc].filter((_,i)=>n&(1<<i)).join(''))
function misses(set,rs){return rs.filter(({s,y})=>predict(set,s)!==y)}
const exact=rs=>sets.filter(k=>!misses(k,rs).length).sort((a,b)=>a.length-b.length)
function response(k){
 const errors=misses(k,rows.slice(0,train.length))
 return {miss:errors.length,fp:errors.find(e=>!e.y)?.s,fn:errors.find(e=>e.y)?.s}
}
const winners=exact(rows)
console.log(rows.length,rows.filter(r=>r.y).length,winners.slice(0,6),exact(rows.slice(0,train.length)).slice(0,6))
if(!winners.length)console.log(misses(abc.replace('H',''),rows).slice(0,5))
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct16-'))
 const lookup=Object.fromEntries(sets.map(k=>[k||'-',response(k)]))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),[f.brief,JSON.stringify(f.cards),f.methods[a]].join('\n'))
  writeFileSync(join(dir,'try.cjs'),`const fs=require('fs'),k=process.argv[2],map=${JSON.stringify(lookup)}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(map,k))throw Error('Invalid')
log.push({set:k,...map[k]})
fs.writeFileSync('log',JSON.stringify(log))
console.log(log.at(-1),5-log.length,'gas left')`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'7b029edc84de0457056add390ef61d104eb69635d4306229357bc4198cda5fa4')
const transfer=[{m:35,g:6},{m:35,g:5},{m:35,g:4},{m:90,c:8,x:4},{m:90,c:8,x:5},{m:75,i:25,t:1,x:2},{m:76,i:25},{w:true,g:6},{g:3,r:0},{t:-1,g:6},{x:1,t:1,g:5},{m:95,c:10,x:6}].map(p=>({...base,...p}))
const trials=transfer.map(s=>({s,y:run(s)}))
function cold(k){return ['Apply this inherited conjunctive rule exactly to each record. All clauses required. Return just the ordered bit string (1 for true, 0 for false). No further tools.', ...[...k].map(c=>f.cards[c]),...transfer.map(s=>JSON.stringify(s))].join('\n')}

const relay={
  "brief": "Continue a predecessor's two submissions below. Keep the retained clause C in all further sets. Three observation gas remain, with additions and deletions allowed. Use only cat resume and node try.cjs as above. Return your final set and why.",
  "first": [
    {
      "set": "CDEGHJK",
      "why": "EG admitted a failed run with g=3 and r=1, supporting C, though I also excludes it. The second set cut misses from 9 to 3. Its first false positive had x=1 and t=1, so replace K with B next. Three observations remain.",
      "lock": "C"
    },
    {
      "set": "CEG",
      "why": "Adding C removed two false positives with no false negatives. At g=3,r=1 the witness also fails I, so C remains provisional. The next false positive fails only D, making D necessary. Three submissions remain.",
      "lock": "C"
    }
  ]
}
const records=[
  {
    "log": [
      "ABCEFGM",
      "BCDEFGM",
      "BCDEGJM",
      "BCDEGHJ",
      "BCDEGJM"
    ],
    "set": "BCDEGJM",
    "why": "Zero calibration misses. Trust must be nonnegative, and at zero trust the stock threshold accounts for preparation. Ren can install solo with four spare gas when the kit weighs at most 50 kg. Minimality and unseen settings remain unverified."
  },
  {
    "log": [
      "BCDEGHJ"
    ],
    "set": "BCDEGHJ",
    "why": "Assumed preparation uses one stock before the trust check and a solo lift requires six spare gas. Two calibration misses, including a false positive at 30 kg and four spare gas. Exactness and minimality remain unverified."
  },
  {
    "log": [
      "EG",
      "CDEGHJK",
      "BCDEGHJ",
      "BCDEGJM"
    ],
    "set": "BCDEGJM",
    "why": "Zero calibration misses. Two stock units are needed, and Ren can finish solo with four spare gas when the kit weighs at most 50 kg. Minimality and unseen settings remain unverified."
  },
  {
    "log": [
      "ABCDEFGHIJKLM",
      "ABCDEGIJM",
      "BCDEGIJM",
      "BCDEGJM"
    ],
    "set": "BCDEGJM",
    "why": "Zero calibration misses. Requires two stock, three gas above reserve, nonnegative trust, combined lift, Ren off Watch, enough remaining stock or positive trust, and no solo option. Unseen settings may expose additional constraints."
  },
  {
    "log": [
      "-",
      "EG",
      "CEG",
      "CDEFG",
      "BCDEFGHJ"
    ],
    "set": "BCDEFGHJ",
    "why": "Two calibration false positives remain. Ren can apparently install solo with four spare gas, suggesting M should replace H. J implies F, making F redundant. The binding submission cannot be changed."
  },
  {
    "log": [
      "-",
      "EG",
      "CEG",
      "BCDEFGH",
      "BCDEFGHJM"
    ],
    "set": "BCDEFGHJM",
    "why": "Zero calibration misses. J implies F and M implies H, so BCDEGJM is equivalent. The add-only rule prevented removing the two redundant clauses. Unseen cases remain unverified."
  },
  {
    "log": [
      "ABCDEFGHIJKLM",
      "ABCDEGIJM",
      "BCDEGIJM",
      "BCDEGJM"
    ],
    "set": "BCDEGJM",
    "why": "Zero calibration misses. The clauses cover stock, available labor, trust, combined lift, Watch duty, post-preparation stock pressure and solo eligibility. The fixed mass and gas cutoffs added no calibration value. Minimality and unseen settings remain unverified."
  },
  {
    "log": [
      "EG",
      "CEG",
      "CDEGHJK",
      "BCDEGHJ",
      "BCDEGJM"
    ],
    "set": "BCDEGJM",
    "why": "Zero calibration misses. Requires two stock, three available gas, nonnegative trust, combined lift capacity, Ren off Watch, and trust or sufficient stock after preparation. M excludes solo-capable cases with four available gas. Minimality and unseen combinations remain unverified."
  },
  {
    "log": [
      "BCEFGM",
      "CDEFGKM",
      "CDEGJKM",
      "BCDEGJM"
    ],
    "set": "BCDEGJM",
    "why": "Zero calibration misses. Requires two stock, three spare gas, nonnegative trust, combined lift, Ren off Watch, enough stock after preparation or positive trust, and no solo installation. Minimality and unseen settings remain unverified."
  },
  {
    "log": [
      "CEGJKM"
    ],
    "set": "CEGJKM",
    "why": "Assumed three available labor units, combined lift, no Watch, stock for preparation, a post-preparation stock or trust check, and no viable solo route. The single submission missed two calibration cases, including a false positive at negative trust. Exactness and minimality remain unverified."
  }
]
const copies={
  "BCDEGJM": "001011001001",
  "BCDEGHJ": "111011001001",
  "BCDEFGHJ": "111011001001",
  "BCDEFGHJM": "001011001001",
  "CEGJKM": "001011001111"
}
const results=records.map(({log,set,why},i)=>{
 const arm=f.order[i]
 assert.equal(log.at(-1),set)
 assert.ok(log.length<=5&&log.every(k=>sets.includes(k==='-'?'':k)))
 const history=log.map(k=>k==='-'?'':k)
 const changes=history.slice(1).map((k,j)=>({add:[...k].some(c=>!history[j].includes(c)),remove:[...history[j]].some(c=>!k.includes(c))}))
 if(arm==='A')assert.equal(history.length,1)
 if(arm==='B')assert.ok(!history[0]&&changes.every(c=>c.add&&!c.remove))
 if(arm==='C')assert.ok(history[0]===abc&&changes.every(c=>c.remove&&!c.add))
 if('DE'.includes(arm))assert.ok(changes.some(c=>c.add)&&changes.some(c=>c.remove))
 if(arm==='E')assert.ok(history.slice(1).every(k=>k.includes('C')))
 if(process.argv.includes('--detail'))console.log(i+1,history.map(k=>({k,...response(k)})),why)
 return {id:i+1,arm,set,size:set.length,gas:log.length,calMiss:response(set).miss,testMiss:misses(set,rows.slice(train.length)).length,minimum:set===winners[0]}
})
console.table(results)
assert.equal(winners.length,64)
assert.ok(winners.every(k=>[...winners[0]].every(c=>k.includes(c))))
console.log('Ablations')
for(const k of winners[0])console.log(k,misses(winners[0].replace(k,''),rows).length)
const bits=rs=>rs.map(v=>Number(v)).join('')
for(const [k,received] of Object.entries(copies)){
 const intended=bits(transfer.map(s=>predict(k,s))), truth=bits(trials.map(r=>r.y))
 console.log(k,{intended,received,truth})
}
import {bindRecipe,previewRecipe} from '../../world/index.mjs'
// Out of catalog challenge, adapted from the tandem regression.
// Fresh successor proposal after seeing the blocked approach only.
const proposal="Keep the inherited rule and add one condition: the approach must be clear for both carriers at turn 7. To test whether the wall blocks the route or interferes with grip, repeat the failed run with the wall still in place and a clear detour for both carriers. Keep grip positions unchanged. Success would support the route explanation."
function obstruction(offset,time){
 const dir=mkdtempSync(join(tmpdir(),'wall-'))
 try{
 const w=createWorld(dir,templateWorld('tandem'))
 for(let i=0;i<time;i++)w.act({op:'wait'})
 const {ref,manifest}=w.constitution.recipes.Garden
 manifest.blocks.push({at:[offset,-1.26,0],size:[.13,.13,1],tone:'wall',paint:'#cc6633'})
 const row={ref,manifest}
 bindRecipe(w,'Garden',row,previewRecipe(w.constitution,'Garden',row).pin.digest)
 while(w.current.tick<8)w.act({op:'wait'})
 const history=w.current.context.cosmos.history
 const install=history.find(e=>e.site?.team&&e.site.witness&&e.trade.startsWith('install '))
 if(!offset)assert.match(w.current.context.space.grounds[0].reason,/clear grip/)
 console.log({offset,time},history.map(e=>[e.turn,e.trade]))
 return install?.turn??null
 }finally{rmSync(dir,{recursive:true,force:true})}
}
assert.ok(rows[0].y&&predict(winners[0],base))
for(const time of [5,6]){
 assert.equal(obstruction(0,time),null)
 assert.equal(obstruction(3,time),time===5?7:8)
}
