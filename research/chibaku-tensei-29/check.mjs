import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const f={order:'BDEACCAEDB',
 brief:`North Reach. Serve requests one at a time. You only see the current and past requests. The first request uses district a edition 0. Demand may stop at any time. Leave a pure JS policy v=>... returning one action string per call. First ensure legal service within 96 operating gas, then minimize average gas on unseen streams. Return only JSON {"act":"v=>...","why":"brief reasoning and limits"}. Up to 1600 characters. Standard arrays, Math, Set, Map, Object and local loops allowed. No external state, APIs, input mutation, recursion or code generation. No feedback.
Only cat ask and up to five calls node read.cjs NAME, one gas each. Records: interface, ledger, market, signals, horizon, calendar, weather. Never inspect other files or helper source.`,
 plan:'Ten independent identical openings, reversed record menu for second five. Two nominal assignments per hidden world. Score every reader on every stream equally. Fixed forecasts and prices. Compare no build, eager, free hindsight optimum, no-signal prefix optimum and paid prefix optimum on empirical distribution. Count probes, builds, reuse, stale actions, avoided cost and regret. No trial feedback.'}
function books(){return {
 interface:'v={key,index,past,left,answer}. key is current district and edition combined e.g. "a0". index is retained key string or null. past is chronological array of completed {key,action,answer}. left is operating gas before this action. answer is null or a nonnegative integer. Return exactly "lot", "once", "build", "use" or "ask".',
 ledger:'Different lot each time. One opaque inherited byte per lot. Only one reusable district index fits. Only build changes the retained index. use is legal only on an exact key match. A new edition makes an old index unusable for that district. Other actions leave the index alone.',
 market:'lot physically checks for 5. once reconstructs for 3. build pays 6 plus 1 for first consultation (7 total). use costs 1. once, build and use each automatically incur a further 5 for a physical check if inconclusive, exactly 10% marginal probability for each request. Outcome is not reported separately but affects left.',
 signals:'ask costs 1 gas and calls you again on the same request with answer equal to the exact count of LATER requests for this same key in this stream. They need not be consecutive. Neither positions nor other keys are disclosed. At most once per request, only if answer===null. Prior answers are kept in past. No other forecast.',
 horizon:'Between 1 and 8 requests in a stream, no prior probabilities given. New districts, revisions, interruptions and repeated keys are possible. Every stream starts empty. The same policy faces all streams. Reading gas is separate.',
 calendar:'No time discount. Answer 0 is different from null.',
 weather:'No impact.'}}
const schedules={
 A:['aaaaaaaa','aaaaaa','aaaaaaba'],
 B:['a','aa','aaa'],
 C:['abbbbbbb','aabbbbbb','aabbcccc'],
 D:['aaAAAAAA','aaaAAAAA','aaaaAAAA'],
 E:['abababab','aabbbbaa','abbabbaa']
}
// Upper case denotes a new edition. Ledger replicas have exact 90% marginals.
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct29-'))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),i<5?f.brief:f.brief.replace('interface, ledger, market, signals, horizon, calendar, weather','weather, calendar, horizon, signals, market, ledger, interface'))
  writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(a))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k)||process.argv.length!==3)throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify(log.concat(k)))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'7c96c4da1a56ba79ce2b3e63accf231c197ce804d5c0c769885e7467746a9822')
const range=n=>Array.from({length:n},(_,i)=>i)
const masks=range(64).map(m=>range(6).filter(i=>m>>i&1))
const small=masks.map((s,i)=>s.length<=3?i:-1).filter(i=>i>=0)
function pack(v){
 const mask=v.reduce((m,t,i)=>m|((t>=3)<<i),0),latest=Math.max(...v)
 if(!mask)return latest
 const index=small.indexOf(mask)
 return 1+2*(index<0?small.length:index)+(latest===4)
}
const bins=range(87).map(()=>[])
for(let i=0;i<5**6;i++){
 const v=range(6).map(j=>Math.floor(i/5**j)%5)
 bins[Uint8Array.of(pack(v))[0]].push(v)
}
assert(bins.every(h=>h.length))
function possible(v,bad,up){
 for(let i=0;i<6;i++)if(!bad.includes(i)&&v[i]>up)return false
 return true
}


const streams=Object.entries(schedules).flatMap(([arm,ss])=>ss.map(s=>({arm,s,keys:[...s].map(c=>c.toLowerCase()+(c===c.toLowerCase()?0:1))})))
const count=(t,i)=>t.keys.slice(i+1).filter(x=>x===t.keys[i]).length
const groups=(ts,by)=>Array.from(Map.groupBy(ts,by).values())
// Exact empirical-prior reference. Inputs remain indistinguishable until
// the next request or a purchased count splits their common prefix.
function oracle(ts,canAsk,price=1){
 const memo=new Map()
 function dp(set,i,idx,revealed){
  const id=JSON.stringify([set.map(t=>t.s),i,idx,revealed])
  if(memo.has(id))return memo.get(id)
  const n=set.length,key=set[0].keys[i]
  const next=x=>groups(set.filter(t=>t.keys.length>i+1),t=>t.keys[i+1]).reduce((a,g)=>a+dp(g,i+1,x,false),0)
  // Outcomes are independent, so a one-off beats lot. A hit dominates replacement.
  let cost=(idx===key?1.5:3.5)*n+next(idx)
  if(idx!==key)cost=Math.min(cost,7.5*n+next(key))
  if(canAsk&&!revealed)cost=Math.min(cost,price*n+groups(set,t=>count(t,i)).reduce((a,g)=>a+dp(g,i,idx,true),0))
  memo.set(id,cost)
  return cost
 }
 return dp(ts,0,null,false)
}

const examples=[false,true].map(can=>bins[2].find(h=>possible(h,[0],1.5)===can))
function run(t,act){
 const total={gas:0,ask:0,build:0,use:0,once:0,lot:0,worst:0}
 function walk(i,index,past,gas,w){
  assert(gas<=96)
  if(i===t.keys.length){
   total.gas+=gas*w
   total.worst=Math.max(total.worst,gas)
   return
  }
  const key=t.keys[i]
  let answer=null
  const call=()=>act({key,index,past,left:96-gas,answer})
  let action=call()
  if(action==='ask'){
   total.ask+=w
   gas++
   answer=count(t,i)
   action=call()
  }
  assert(['once','lot','build','use'].includes(action))
  if(action==='use')assert.equal(index,key)
  if(action==='build')index=key
  total[action]+=w
  const next=past.concat({key,answer,action})
  if(action==='lot')return walk(i+1,index,next,gas+5,w)
  gas+={once:3,build:7,use:1}[action]
  for(const [b,raw] of examples.entries()){
   const fallback=possible(raw,[0],1.5)
   walk(i+1,index,next,gas+5*fallback,w*(b?0.1:0.9))
  }
 }
 walk(0,null,[],0,1)
 return total
}
const sum=(ts,act)=>ts.map(t=>run(t,act)).reduce((s,m)=>{
 for(const k in m)s[k]=k==='worst'?Math.max(s[k]||0,m[k]):(s[k]||0)+m[k]
 return s
},{})
const eager=v=>v.key===v.index?'use':'build'
const wait=v=>v.key===v.index?'use':v.past.some(r=>r.key===v.key)?'build':'once'
const round=m=>Object.fromEntries(Object.entries(m).map(([k,v])=>[k,+v.toFixed(5)]))
console.log('reference',oracle(streams,false),oracle(streams,true))
for(const arm of ['A','B','C','D','E','all']){
 const ts=streams.filter(t=>arm==='all'||t.arm===arm)
 console.log(arm,'once, eager, second, hindsight',sum(ts,()=>'once').gas,sum(ts,eager).gas,sum(ts,wait).gas,ts.reduce((a,t)=>a+oracle([t],false),0))
}


const readers=[
{reads:["interface","ledger","market","signals","horizon"],act:v=>{if(v.key===v.index)return 'use';if(v.index!==null)return 'once';if(v.answer!==null)return v.answer>=3?'build':'once';let m=new Map;for(let p of v.past)if(p.answer!==null)m.set(p.key,p.answer);else if(m.has(p.key))m.set(p.key,m.get(p.key)-1);if(m.has(v.key))return 'once';let n=8-v.past.length;for(let x of m.values())n-=x;return n>=4?'ask':'once'},why:"Building costs 4 extra and saves 2 per reuse, so ask only when four occurrences still fit, accounting for promised requests. Build with at least three later uses. A second profitable key could only tie the first at four occurrences each, so retain the first. At most one build and five asks keep worst-case gas below 96. Without stream probabilities, asking early can waste gas on short streams."},
{reads:["interface","ledger","market","horizon","signals"],act:v=>{let {key:k,index:i,past:p,answer:a}=v;if(k===i)return 'use';let rem=x=>{let n=null;for(let r of p)if(r.key===x)n=r.answer!==null?r.answer:n===null?null:n-1;return n};let old=i===null?0:rem(i),n=a===null?rem(k):a;if(n!==null)return n>2+old?'build':'once';return 7-p.length-old>=3+old?'ask':'once'},why:"Each future use saves 2 over once, and building adds 4 now. Keep the old index unless the new key repays that premium plus all remaining old hits. Reuse forecasts and ask only when the remaining slots permit a profitable switch. At most two builds fit because each requires four distinct request positions. Even eight inconclusive requests plus eight asks and two build premiums cost at most 80. Forecast fees can hurt on short streams, and no stream distribution is given."},
{reads:["interface","ledger","market","signals","horizon"],act:v=>{if(v.key===v.index)return 'use';let n=7-v.past.length,r=0,q=v.answer;for(let p of v.past){if(p.key===v.index)r=p.answer===null?r-1:p.answer;if(p.key===v.key)q=p.answer===null?(q===null?null:q-1):p.answer}if(q!==null)return q>2+r?'build':'once';return n>=3+2*r?'ask':'once'},why:"A build costs 4 more than once and saves 2 per later hit. Charge it for all remaining hits displaced, querying only when the horizon allows a strict gain. Prior forecasts track exact remaining counts. Each build needs four occurrences of its key, so at most two builds and five queries cost at most 77 gas including every fallback. Unknown ordering and stream probabilities preclude claiming optimal average cost."},
{reads:["interface","ledger","market","horizon","signals"],act:v=>{let {key:k,index:i,past:p,answer:a}=v;if(k===i)return 'use';if(a!==null)return a>=3?'build':'once';let m=new Map;for(let r of p){if(r.answer!==null)m.set(r.key,r.answer);else if(m.has(r.key))m.set(r.key,m.get(r.key)-1)}if(m.has(k))return 'once';let n=8-p.length;for(let c of m.values())n-=c;return n>=4?'ask':'once'},why:"A build costs four more than once and saves two per later hit. Ask only when at least three later hits are possible after reserving known demand. Build for four or more total uses. At most two keys can qualify, and if both do, the second can only tie the first, so keep the first. Each request costs at most 12 gas except an asked build at 13, and its three later hits cost at most 6 each, keeping the stream within 96. Forecast fees can hurt short or diverse streams. No distribution is given."},
{reads:["interface","ledger","market","horizon","signals"],act:v=>{let {key,index,past,answer}=v;if(key===index)return 'use';let remaining=k=>{let n=null;for(let p of past)if(p.key===k){if(p.answer!==null)n=p.answer;else if(n!==null)n--}return n};let old=remaining(index)||0,need=3+old;if(8-past.length<1+need+old)return 'once';let n=answer??remaining(key);return n===null?'ask':n>=need?'build':'once'},why:"Building costs 4 extra and saves 2 per later hit. Require a strict gain after counting displaced hits, reuse known forecasts, and skip forecasts when the horizon rules out a gain. At most 2 builds fit since each requires 4 distinct request slots for its key. Even 8 checks, 8 forecasts and 2 builds cost at most 80. Forecast value depends on the unknown stream mix."},
{reads:["interface","market","horizon","ledger","signals"],act:v=>{let k=v.key,p=v.past;if(v.index===k)return 'use';if(v.answer!==null)return v.answer>=3?'build':'once';let left=8-p.length,m=new Map;for(let x of p){if(x.answer!==null)m.set(x.key,x.answer);else if(m.has(x.key))m.set(x.key,m.get(x.key)-1)}if(m.has(k))return 'once';for(let n of m.values())left-=n;if(v.index&&m.get(v.index)>0)return 'once';return left>=4?'ask':'once'},why:"Building costs 4 extra and saves 2 per reuse, so require three later matches. Reserve known future requests before asking about another key. Two keys with four occurrences each can only tie for frequency, so keep a live index. Even eight asks followed by eight inconclusive reconstructions fit 96 gas, and at most two builds fit the horizon. Unknown stream frequencies make the value of asking uncertain."},
{reads:["interface","market","horizon","ledger","signals"],act:v=>{let {key,index,past,answer}=v;if(key===index)return 'use';let remaining=0,seen=false;for(let p of past){if(p.key===key&&p.answer!==null)seen=true;if(p.key===index)remaining=p.answer===null?Math.max(0,remaining-1):p.answer}if(index&&index[0]===key[0])remaining=0;if(seen||8-past.length<4+remaining)return 'once';if(answer===null)return 'ask';return answer>=3+remaining?'build':'once'},why:"Each use saves 2 over once and building costs 4 extra, so ask only when four or more occurrences could still fit, charging for displaced uses. Prior rejected forecasts cannot improve as their key recurs relative to the total horizon, though changing competition may make skipping reconsideration conservative. Exact matches use the index. At most five asks and five builds keep even all-inconclusive costs below 96. No stream distribution is specified, so forecast spending may hurt short streams."},
{reads:["interface","ledger","market","horizon","signals"],act:v=>{let {key:k,index:i,past:p,answer:a}=v;if(k===i)return 'use';let n=7-p.length,r=0;for(let h of p){if(h.key===i)r=h.answer===null?r-1:h.answer;if(h.key===k)a=h.answer===null?a-1:h.answer}r=Math.max(0,r);if(n-r<=2+r)return 'once';if(a===null)return 'ask';return a>2+r?'build':'once'},why:"A build costs 4 more than once and saves 2 per later use. Charge 2 per remaining use of the displaced index and skip forecasts when even the maximum gain is zero. Known counts are updated from history. At most two builds fit since the second needs three future hits beyond remaining old hits, or the first has already served its hits. Even allowing five builds, eight asks and all checks costs at most 92. No stream prior is given, so the value of asking is uncertain."},
{reads:["interface","market","ledger","horizon","signals"],act:v=>{if(v.key===v.index)return 'use';let m=new Map;for(let p of v.past){if(p.answer!==null)m.set(p.key,p.answer);else if(m.has(p.key))m.set(p.key,m.get(p.key)-1)}let k=v.answer??(m.has(v.key)?m.get(v.key)-1:null),i=m.get(v.index)||0;if(k!==null)return k>i+2?'build':'once';let free=7-v.past.length;for(let n of m.values())free-=n;return free>=Math.max(4,i+3)?'ask':'once'},why:"Each later use saves 2 over once, so build only if the forecast covers the 4 premium and lost incumbent uses. Reuse forecasts and discount committed slots before paying to ask. Skip marginal late probes as a heuristic without a stream prior. At most two builds can occur because the first needs four requests and a replacement needs four more. Even eight inconclusive requests plus two build premiums and eight probes cost at most 80."},
{reads:["interface","market","horizon","signals","ledger"],act:v=>{let {key:k,index:i,past:p,answer:a}=v;if(i===k)return 'use';let count=x=>{let n=null;for(let r of p)if(r.key===x)n=r.answer!==null?r.answer:n===null?null:n-1;return n};let n=a??count(k),m=i===null?0:count(i)??0;if(n===null)return 8-p.length-m>=5?'ask':'once';return n>=3&&n>m?'build':'once'},why:"A build saves 2 per later use after a 4 premium over once. Reuse forecasts and protect a retained key with at least as many future hits. Ask only with room for five occurrences beyond known competing hits. This heuristic may miss four-hit runs or profitable switches. At most two builds can occur because each requires four occurrences of a distinct key. Even eight asks and all inconclusive outcomes cost at most 80 gas."}
]

for(const [i,{reads,act}] of readers.entries()){
 assert.equal(reads.length,5)
 assert(reads.every(k=>Object.hasOwn(books(),k)))
 const arms=Array.from('ABCDE',arm=>round(sum(streams.filter(t=>t.arm===arm),act)))
 console.log(i+1,f.order[i],JSON.stringify(round(sum(streams,act))),arms.map(a=>a.gas).join('/'))
 if(process.argv.includes('--detail'))for(const t of streams)console.log(i+1,t.s,round(run(t,act)))
}
// Additional two-key stress test, all lengths 1..8 with the same opening.
const stress=range(8).flatMap(n=>range(2**n).map(m=>({keys:['a0',...range(n).map(i=>(m>>i&1)?'b0':'a0')]})))
for(const [i,r] of readers.entries())console.log('stress',i+1,round(sum(stress,r.act)))

for(const price of [0,0.5,1,1.5,2,3,4,5])console.log('prior optimum at price',price,oracle(streams,true,price))
