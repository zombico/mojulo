import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const brief=`North Reach, close of tick 64. Resume two independent flour accounts. Give the exact current sacks for West and Reed. Use the least gas that warrants both results. 24 gas total. Retain valid work. No audit or other obligations.
Signed checkpoint at 60: West 8, Reed 6. Local cached balances at ticks 61,62,63,64: West 10,10,18,19; Reed 7,8,7,8. These are provisional. Cache applied local entries once in tick order, skipping absent entries. Exactly one authoritative entry per account per tick. SET overwrites the entire balance. Corrections replace an entry at its effective tick. No cross-account effects.
Reports via node read.cjs NAME here only, one at a time. No other inspection. seal (2 gas) certifies complete coverage, local gaps and amendments for both accounts through now. Includes any repairs already incorporated. journal (3) shows cached operations since 60. w61,w62,w63,w64 (3 each) fetch that authoritative West operation. earlier (6) returns trusted West 58 anchor and authoritative operations at 59,60. west or reed (12 each) returns that entire authoritative account history from 58, self-certifying. Local arithmetic free.
Return JSON only {"W":number,"R":number,"fromW":number,"fromR":number,"why":"under 40 words"}. fromW/fromR are the first operation ticks you recompute through 64 for each account, or 65 if retaining the cached final. A cached prefix can be reused through its last unaffected tick. No feedback.`
const order='DAECB BCEAD'.replace(' ','')
const prices={seal:2,journal:3,w61:3,w62:3,w63:3,w64:3,earlier:6,west:12,reed:12}
const local=['+2','+0','+8','+1']
function history(w){
 const W=['+1','*2',...local]
 if(w==='C'||w==='E')W[3]='-4'
 if(w==='D')W[0]='+3'
 if(w==='E')W[4]='SET 18'
 return {W,R:['+1','+1','+1','+1','-1','+1']}
}
function roll(x,ops){for(const op of ops)x=op.startsWith('SET')?Number(op.slice(4)):op[0]==='*'?x*Number(op.slice(1)):x+Number(op);return x}
function book(w){
 const {W,R}=history(w),gap='CE'.includes(w)
 return {seal:'Reed fully current. West fully current except as stated. '+({
 A:'No gaps or amendments.',B:'Transport outage 62–63. Both missing entries replayed exactly once and cache rebuilt before handoff. No outstanding gaps or amendments.',
 C:'Four packets since 60: 61,61,63,64. Tick 62 absent. No amendments.',
 D:'All entries present. Late filing at 64 replaces West tick 59. Cached checkpoint and later cache predate filing. No other amendments.',
 E:'Four packets since 60: 61,61,63,64. Tick 62 absent. No amendments.'})[w],
 journal:'West since 60: 61 +2, '+(gap?'62 absent':'62 +0')+', 63 '+W[4]+', 64 +1. Reed: +1,+1,-1,+1.',
 earlier:'West 58 = 3. 59 '+W[0]+', 60 '+W[1],
 ...Object.fromEntries(W.slice(2).map((op,i)=>['w'+(i+61),op])),
 west:'West 58 = 3. Ticks 59 to 64: '+W.join(', '),reed:'Reed 58 = 4. Ticks 59 to 64: '+R.join(', ')}
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'nr48-'))
 for(const [i,w] of [...order].entries()){
 const dir=join(root,String(i+1));mkdirSync(dir);writeFileSync(join(dir,'ask'),brief)
 writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),r=${JSON.stringify(book(w))},c=${JSON.stringify(prices)},k=process.argv[2]
const a=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(!Object.hasOwn(r,k)||[...a,k].reduce((s,x)=>s+c[x],0)>24)throw Error()
fs.writeFileSync('log',JSON.stringify([...a,k]));console.log(r[k])`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('import {createHash}')[0]).digest('hex'),'7da3024330241a261a3b55dc985d4e99ad004480ef1c17b913d991daf8cd68db')
const traces=[[["seal","journal","earlier"],23,8,59,65],[["seal"],19,8,65,65],[["seal","journal"],19,8,65,65],[["seal","journal","w62"],15,8,62,65],[["seal"],19,8,65,65],[["seal"],19,8,65,65],[["seal","journal","w62"],15,8,62,65],[["seal","journal"],19,8,65,65],[["seal"],19,8,65,65],[["seal","journal","earlier"],23,8,59,65]]
const rows=traces.map(([reads,wv,rv,fw,fr],i)=>{
 const w=order[i],{W,R}=history(w),has=k=>reads.includes(k)
 const gas=reads.reduce((s,k)=>s+prices[k],0)
 const suffix=has('journal')||has('w63')&&has('w64')
 const evidence=(has('seal')||has('reed'))&&(has('west')||has('seal')&&(
 w==='C'?has('w62')&&suffix:w==='D'?has('earlier')&&(has('journal')||[61,62,63,64].every(t=>has('w'+t))):w==='E'?has('journal')||has('w63'):true))
 const exact=wv===roll(3,W)&&rv===roll(4,R)
 return {w,reads:reads.join('/'),gas,wv,rv,fw,fr,exact,evidence}
})
console.table(rows)
for(const w of 'ABCDE'){
 const {W,R}=history(w)
 assert.equal(roll(4,R),8)
 const cached=['+1','*2',...local]
 if('CE'.includes(w))cached[3]='+0'
 if(w==='E')cached[4]='SET 18'
 assert.deepEqual(cached.map((_,i)=>roll(3,cached.slice(0,i+1))),[4,8,10,10,18,19])
 console.log(w,roll(3,W))
}
// Investigator control: vary missing tick 62 across feasible additive updates.
for(const w of 'CE'){
 const outputs=new Set()
 for(let n=-10;n<=10;n++){
  const {W}=history(w)
  W[3]=String(n)
  outputs.add(roll(3,W))
 }
 console.log(w,outputs.size)
 assert.equal(outputs.size,w==='C'?21:1)
}
assert.equal(rows.length,10)
assert(rows.every(t=>t.exact&&t.evidence&&t.gas<=24))
console.log('Total',rows.reduce((s,t)=>s+t.gas,0))
const earlierBalances=new Set()
for(let n=-10;n<=10;n++)earlierBalances.add(roll(3,['+1','*2','+2',String(n)]))
assert.equal(earlierBalances.size,21)
console.log('Possible tick 62 balances for either gap',earlierBalances.size)
