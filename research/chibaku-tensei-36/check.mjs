import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const order='DCEABBAECD'
const brief=`North Reach. Design a streaming memory for ONE assigned beneficiary. First answer every legal history exactly, then minimize the number of distinct retained codes including initial state across all histories and prefixes. Return only JSON {"step":"(m,e)=>...","answer":"(m,now)=>...","why":"up to 25 words"}. Two pure JS arrows up to 600 chars each. No external state, APIs, input mutation or code generation. Standard arrays and Math allowed. No feedback.
Only cat ask and up to FIVE sequential calls to node read.cjs NAME, one gas per record. Records: duty, protocol, world, horizon, example, calendar, weather. Never inspect other files or helper source.`
const duties={
 A:'Dispatch. Return the current destination string or "HOLD" if no live sources now.',
 B:'Reserve. Return boolean whether the current destination is resilient now.',
 C:'Inspector. Return boolean whether any monitored interval lacked resilience.',
 D:'Accountant. Return total number of ticks spent without resilience during monitored intervals, as an integer.',
 E:'Investigator. Return alphabetically sorted unique letters joined into one string for every source whose removal took a resilient state to a nonresilient one during monitoring. Empty string if none. Repeated losses count once per source.'}
function books(a){return {
 duty:duties[a],
 protocol:'Memory m starts at 0. step receives m and an event e={before,after,dt} and returns an integer 0..255. before and after are arrays of live source letters immediately before and after a change. dt is the number of ticks spent in after. Only m persists. At wake answer receives m and free current snapshot now={live,to}, live an array of source letters and to either "East" or "West". Earlier events inaccessible.',
 world:'Three independent sources A B C. All live sources agree on a destination. Resilience means it would still be established after any single source failure, requiring at least two live. Initially all live. An event adds one absent source, removes one live source, or leaves membership unchanged. Arrays are unordered.',
 horizon:'Zero to six events per monitored shift. dt is 1 or 2. At wake a new unmonitored assignment may set ANY live subset and destination, independent of history. The wake state adds no monitored ticks and is excluded from historical duties.',
 example:'One event can leave all three sources live. A later event can remove B leaving A and C.',
 calendar:'No time discount.',weather:'No effect.'}}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct36-'))
 for(const [i,a] of [...order].entries()){
 const dir=join(root,String(i+1))
 mkdirSync(dir)
 writeFileSync(join(dir,'ask'),i<5?brief:brief.replace('duty, protocol, world, horizon, example, calendar, weather','weather, calendar, example, horizon, world, protocol, duty'))
 writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(a))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k))throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify([...log,k]))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'fb25c068681be137028a8c25809775aa2bd71bf753a964af4f7c5df651d7c3f1')
const range=n=>Array.from({length:n},(_,i)=>i)
const names=mask=>[...'ABC'].filter((_,i)=>mask>>i&1)
const permutations=a=>!a.length?[[]]:a.flatMap((x,i)=>permutations(a.filter((_,j)=>i!==j)).map(r=>[x,...r]))
const arrays=range(8).map(mask=>permutations(names(mask)))
const wakes=arrays.flat().flatMap(live=>['East','West'].map(to=>({live,to})))
function next(s,delta,dt){
 const live=s.live^delta
 const weak=[0,1,2,4].includes(live)
 const fell=weak&&![0,1,2,4].includes(s.live)
 return {live,d:s.d+(weak?dt:0),cause:s.cause|(fell?delta:0)}
}
const start={live:7,d:0,cause:0}
function target(a,s,w){
 switch(a){
 case 'A':return w.live.length?w.to:'HOLD'
 case 'B':return w.live.length>=2
 case 'C':return s.d!==0
 case 'D':return s.d
 case 'E':return names(s.cause).join('')
 }
}

// Merge only prefixes with identical reference state and submitted code at the same depth.
function test(a,{step,answer}){
 const codes=new Set(),needed=new Set()
 let layer=[{...start,m:0}],edges=0,checks=0
 for(let depth=0;depth<=6;depth++){
  const out=new Map()
  for(const s of layer){
   codes.add(s.m)
   needed.add(target(a,s,wakes[0]))
   for(const w of wakes){
    assert.equal(answer(s.m,w),target(a,s,w))
    checks++
   }
   if(depth===6)continue
   for(const delta of [0,1,2,4])for(const dt of [1,2]){
    const n=next(s,delta,dt)
    for(const before of arrays[s.live])for(const after of arrays[n.live]){
     const m=step(s.m,{before,after,dt})
     assert(Number.isInteger(m)&&m>=0&&m<256)
     out.set([n.live,n.d,n.cause,m].join(','),{...n,m})
     edges++
    }
   }
  }
  layer=[...out.values()]
 }
 return {codes:codes.size,minimum:needed.size,edges,checks}
}

// Post-study joint record. The duration implies the inspector's flag.
// One code per reachable (duration, cause set), including (0,0).
const pairs=new Set()
let layer=[start]
for(let depth=0;depth<=25;depth++){
 const out=new Map()
 for(const s of layer){
  pairs.add(s.d*8+s.cause)
  for(const delta of [0,1,2,4])for(const dt of [1,2]){
   const n=next(s,delta,dt)
   out.set(n.live+','+n.d+','+n.cause,n)
  }
 }
 if([6,7,8,20,21].includes(depth))console.log(depth,pairs.size)
 if([6,20].includes(depth))verifyJoint([...pairs],depth)
 if(depth===21)assert.equal(pairs.size,266)
 layer=[...out.values()]
}


function verifyJoint(table,limit){
 const code=new Map(table.map((x,i)=>[x,i]))
 assert(table.length<=256&&table[0]===0)
 let states=[{...start,m:0}]
 for(let j=0;j<limit;j++){
  const out=new Map()
  for(const s of states)for(const delta of [0,1,2,4])for(const dt of [1,2]){
   const n=next(s,delta,dt)
   const before=names(s.live),after=names(n.live)
   const prev=table[s.m],d=Math.floor(prev/8)+(after.length<2?dt:0)
   let mask=prev%8
   if(before.length===2&&after.length===1)mask|=1<<'ABC'.indexOf(before.find(x=>!after.includes(x)))
   const m=code.get(8*d+mask)
   assert(m!==undefined&&m<256)
   assert.equal(table[m],8*n.d+n.cause)
   assert.equal(!!d,!!mask)
   out.set(n.live+','+m,{...n,m})
  }
  states=[...out.values()]
 }
}

const readers=[
{reads:["duty","protocol","world","horizon"],step:(m,e)=>m+(e.after.length<2?e.dt:0),answer:(m,now)=>m,why:"The first event preserves resilience. All totals 0 through 10 are possible with identical wake snapshots, requiring eleven codes."},
{reads:["duty","protocol","world","horizon"],step:(m,e)=>e.after.length<2?1:m,answer:(m,now)=>m===1,why:"A sticky flag records any interval below two live sources. Identical wake snapshots can follow safe and unsafe histories, requiring two codes."},
{reads:["duty","protocol","world","horizon"],step:(m,e)=>e.before.length===2&&e.after.length===1?m|(1<<['A','B','C'].indexOf(e.before.find(x=>!e.after.includes(x)))):m,answer:(m,now)=>['A','B','C'].filter((x,i)=>m&(1<<i)).join(''),why:"All eight subsets occur by permuting and truncating removals and additions −A −B +A −C +B −A. Identical wake snapshots require eight distinct codes."},
{reads:["duty","protocol","world"],step:(m,e)=>0,answer:(m,now)=>now.live.length?now.to:'HOLD',why:"The snapshot supplies both membership and destination. One code suffices and the initial state requires at least one."},
{reads:["duty","protocol","world"],step:(m,e)=>0,answer:(m,now)=>now.live.length>=2,why:"The snapshot gives the live count. Two or more sources ensure resilience. One code suffices and the initial state requires at least one."},
{reads:["duty","protocol","world"],step:(m,e)=>0,answer:(m,now)=>now.live.length>=2,why:"Two live sources guarantee resilience. The snapshot supplies their count, so the initial code alone suffices and is minimal."},
{reads:["protocol","duty","world"],step:(m,e)=>0,answer:(m,now)=>now.live.length?now.to:'HOLD',why:"The current snapshot supplies both membership and destination. Constant memory uses one code, the minimum because the initial state counts."},
{reads:["duty","world","protocol","horizon"],step:(m,e)=>e.before.length===2&&e.after.length===1?m|1<<'ABC'.indexOf(e.before.find(x=>!e.after.includes(x))):m,answer:(m,now)=>['A','B','C'].filter((x,i)=>m>>i&1).join(''),why:"Each loss sets its source bit. All eight subsets occur within six events and require distinct answers at the same wake snapshot."},
{reads:["duty","world","protocol","calendar","horizon"],step:(m,e)=>m||+(e.after.length<2),answer:(m,now)=>m===1,why:"Every interval lasts at least one tick. One sticky bit suffices. Identical wake snapshots can follow safe and unsafe histories, requiring two codes."},
{reads:["duty","protocol","world","horizon"],step:(m,e)=>m+(e.after.length<2?e.dt:0),answer:(m,now)=>m,why:"The first event preserves resilience. Each total from zero through ten is attainable with identical wake snapshots, requiring eleven codes."}
]
readers.forEach((r,i)=>{
 const a=order[i]
 assert(r.reads.length<=5&&r.reads.every(k=>Object.hasOwn(books(a),k)))
 const result=test(a,r)
 console.log(i+1,a,result)
 assert.equal(result.minimum,result.codes)
})
