import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const f={order:'ECBAD DABCE'.replace(' ',''),
 brief:`North Reach. Leave a pure JS policy choosing actions before the next shift. Charge all actions to 96 operating gas. Serve every order legally, minimize expected gas, then minimize expected refreshes. Return only JSON {"act":"v=>...","why":"brief rationale and uncertainty"}. One JS arrow up to 2000 characters. Standard arrays, Map, Set, Object, Math and local functions allowed. No external state, APIs, code generation or input mutation. No feedback.
Only cat ask and up to five calls node read.cjs NAME, one gas each. Records: interface, ledger, market, signals, outlook, calendar, weather. Never inspect other files or helper source.`,
 plan:'Two readers per arm, menu reversed in second half. Four hidden packets per arm. Evaluate all weighted branches, transfer separately. Compare unrevised forecasts, best without checks, compulsory refresh, one refresh, unrestricted and full foresight. Include combined revisions after scoring.'}
const outlook={
 A:'Original commitments remain stable.',
 B:'Some previously booked orders may be cancelled.',
 C:'New orders may appear on previously quiet lines.',
 D:'A new ledger edition can take the place of the old one.',
 E:'A single upstream change may alter several lines together.'
}
function books(a){return {
 interface:'v={old,index,rows,asked}. Four lines numbered 0..3 (a0,a1,b0,c0). old is the original four-count forecast. index is the retained line number or -1 for empty. rows contains {n,w} with four nonnegative order counts n and positive relative weight w. asked is an array of line numbers already refreshed. Return integer 0..3 to refresh one unasked line, or string "keep" or "build0","build1","build2","build3" to commit.',
 ledger:'One index slot. Before demand unfolds, either keep the current slot or build one line, replacing the slot for the whole shift. A line only benefits its exact district and edition. Lines 0 and 1 represent distinct editions. A shift has at most eight orders. No mid-shift changes.',
 market:'Build costs 6 even if never used. Keeping is free. Each actual order uses its matching index for 1, otherwise individual reconstruction costs 3. Either path adds a mandatory 5 gas physical check on inconclusive evidence (10% independent probability per order). Service is automatic after committing. Reading gas separate.',
 signals:'Rows are all possible joint outcomes with correct relative probabilities. A refresh costs 1 and reveals the true count of one line by filtering rows to those consistent with the answer, preserving weights. You are called again with narrowed rows and updated asked. No repeats. No further changes. The original forecast may be superseded.',
 outlook:outlook[a],calendar:'No discount. You may commit immediately.',weather:'Fog has no cost.'}}
 // [inherited counts, retained line, joint scenarios with relative weights]
const packets={
 A:[['6000',-1,'6000'],['3020',-1,'3020'],['4010',0,'4010'],['1050',0,'1050']],
 B:[['7000',-1,'7000 0000'],['7000',-1,'7000:9 0000'],['6020',2,'6020 0020'],['5030',0,'5030 0030']],
 C:[['0000',-1,'0000 0080'],['0000',-1,'0000:9 0080'],['2000',0,'2000 2060'],['0000',-1,'0000 0040']],
 D:[['7000',0,'7000 0700'],['5000',-1,'5000 0500'],['4000',0,'0400'],['6000',0,'6000:9 0600']],
 E:[['6000',-1,'6000 0060 0006'],['6000',-1,'6000 2050 1006'],['6020',2,'6020 2060 2006'],['4000',-1,'4000 0040 0004']]
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'ct30-'))
 for(const [i,a] of [...f.order].entries()){
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  writeFileSync(join(dir,'ask'),i<5?f.brief:f.brief.replace('interface, ledger, market, signals, outlook, calendar, weather','weather, calendar, outlook, signals, market, ledger, interface'))
  writeFileSync(join(dir,'read.cjs'),`const fs=require('fs'),k=process.argv[2],d=${JSON.stringify(books(a))}
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length>=5||!Object.hasOwn(d,k)||process.argv.length!==3)throw Error('Invalid')
fs.writeFileSync('log',JSON.stringify(log.concat(k)))
console.log(JSON.stringify(d[k]))`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()

assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('\nassert.equal(createHash')[0]).digest('hex'),'75ccb39aed0f257e51bcce3058a5260ba893ccfd2c43c5e137c1fb5e4d49d298')
const sum=a=>a.reduce((s,x)=>s+x,0)
const lines=[0,1,2,3],ends=['keep',...lines.map(i=>'build'+i)]
function parse([old,index,s]){
 return {old:Array.from(old,Number),index,asked:[],rows:s.split(' ').map(t=>{
  const [digits,w=1]=t.split(':')
  const n=Array.from(digits,Number)
  assert(n.length===4&&sum(n)<=8)
  return {n,w:+w}
 })}
}
// Integer half-gas, unnormalized probability weights. The physical component
// is identical across commitments because both service paths check on failure.
function cost(v,a,n){
 const i=a==='keep'?v.index:+a.at(-1)
 return (a==='keep'?0:12)+7*sum(n)-4*(n[i]??0)
}
const mass=v=>sum(v.rows.map(r=>r.w))
function branches(v,i){
 return Array.from(Map.groupBy(v.rows,r=>r.n[i]).values(),rows=>({...v,rows,asked:v.asked.concat(i)}))
}
function oracle(v,depth=4,fee=1){
 const choices=ends.map(a=>({a,g:sum(v.rows.map(r=>r.w*cost(v,a,r.n))),q:0}))
 if(depth)for(const i of lines)if(!v.asked.includes(i)){
  const parts=branches(v,i)
  if(parts.length===1)continue
  const next=parts.map(x=>oracle(x,depth-1,fee))
  choices.push({a:i,g:2*fee*mass(v)+sum(next.map(o=>o.g)),q:mass(v)+sum(next.map(o=>o.q))})
 }
 return choices.sort((a,b)=>a.g-b.g||a.q-b.q)[0]
}

const readers=[
{reads:["interface","ledger","market","signals","outlook"],act:v=>{let f=(r,a)=>{let W=0,s=[0,0,0,0];for(let {n,w} of r){W+=w;for(let i=0;i<4;i++)s[i]+=2*w*n[i]}let g=v.index<0?0:s[v.index],q=0,b='keep';for(let i=0;i<4;i++)if(s[i]-6*W>g){g=s[i]-6*W;b='build'+i}for(let i of a){let m=new Map;for(let x of r){let k=x.n[i];if(!m.has(k))m.set(k,[]);m.get(k).push(x)}if(m.size<2)continue;let h=-W,t=W;for(let z of m.values()){let [u,p]=f(z,a.filter(j=>j!==i));h+=u;t+=p}if(h>g||h===g&&t<q){g=h;q=t;b=i}}return [g,q,b]};return f(v.rows,[0,1,2,3].filter(i=>!v.asked.includes(i)))[2]},why:"Exact recursion compares weighted index savings after build and refresh costs, breaking ties by fewer expected refreshes. Physical checks are uncertain but independent of the policy. Even eight checked orders, a build, four refreshes and five reads cost at most 79 gas."},
{reads:["interface","ledger","market","signals"],act:v=>{let solve=(rows,asked)=>{let w=0,s=[0,0,0,0];for(let r of rows){w+=r.w;for(let i=0;i<4;i++)s[i]+=2*r.w*r.n[i]}let best=[v.index<0?0:s[v.index],0,'keep'];for(let i=0;i<4;i++){let g=s[i]-6*w;if(g>best[0])best=[g,0,'build'+i]}for(let i=0;i<4;i++){if(asked.includes(i))continue;let groups=new Map;for(let r of rows){let k=r.n[i];if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}if(groups.size<2)continue;let g=-w,q=w;for(let a of groups.values()){let b=solve(a,asked.concat(i));g+=b[0];q+=b[1]}if(g>best[0]||g===best[0]&&q<best[1])best=[g,q,i]}return best};return solve(v.rows,v.asked)[2]},why:"Exact recursion maximizes weighted savings over reconstruction, charging 6 per build and 1 per refresh, with fewer expected refreshes breaking ties. Independent physical checks affect every policy equally. Even four refreshes, a build and eight worst-case orders cost at most 74 gas."},
{reads:["interface","ledger","market","signals"],act:v=>{const f=(r,m)=>{let W=0,s=[0,0,0,0];for(const {n,w} of r){W+=w;for(let i=0;i<4;i++)s[i]+=2*w*n[i]}let b=[-(s[v.index]||0),0,'keep'];for(let i=0;i<4;i++){let c=6*W-s[i];if(c<b[0])b=[c,0,'build'+i]}for(let i=0;i<4;i++)if(!(m>>i&1)){let g=new Map;for(const a of r){let k=a.n[i];if(!g.has(k))g.set(k,[]);g.get(k).push(a)}if(g.size<2)continue;let c=W,t=W;for(const h of g.values()){let [x,y]=f(h,m|1<<i);c+=x;t+=y}if(c<b[0]||c===b[0]&&t<b[1])b=[c,t,i]}return b};return f(v.rows,v.asked.reduce((m,i)=>m|1<<i,0))[2]},why:"Exact weighted recursion compares commitments and informative refreshes, breaking gas ties by expected refresh count. Reconstruction and uncertain checks contribute the same baseline to all choices. Even eight orders with every check, four refreshes and a build cost at most 74 gas."},
{reads:["interface","ledger","market","signals","outlook"],act:v=>{let solve=(rows,asked)=>{let W=0,s=[0,0,0,0];for(let {n,w} of rows){W+=w;for(let i=0;i<4;i++)s[i]+=2*w*n[i]}let best=[s[v.index]||0,0,'keep'];for(let i=0;i<4;i++)if(s[i]-6*W>best[0])best=[s[i]-6*W,0,'build'+i];for(let i=0;i<4;i++){if(asked.includes(i))continue;let groups=new Map;for(let r of rows){let k=r.n[i];if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}if(groups.size<2)continue;let gain=-W,q=W;for(let g of groups.values()){let [a,b]=solve(g,asked.concat(i));gain+=a;q+=b}if(gain>best[0]||gain===best[0]&&q<best[1])best=[gain,q,i]}return best};return solve(v.rows,v.asked)[2]},why:"Recursively maximize weighted savings over reconstruction, charging builds and refreshes and breaking ties by fewer expected refreshes. Physical checks are mandatory and independent of the decision. Even eight inconclusive orders, a build, four refreshes and five reads cost at most 79 gas. The policy relies on the supplied joint weights."},
{reads:["interface","ledger","market","signals"],act:v=>{let L=[0,1,2,3],f=(r,u)=>{let W=0,N=[0,0,0,0];for(let {w,n} of r){W+=w;for(let i of L)N[i]+=w*n[i]}let b=[-2*(N[v.index]||0),0,'keep'],tryIt=(c,t,a)=>{if(c<b[0]||c===b[0]&&t<b[1])b=[c,t,a]};for(let i of L)tryIt(6*W-2*N[i],0,'build'+i);for(let i of u){let g=new Map;for(let x of r){let k=x.n[i];if(!g.has(k))g.set(k,[]);g.get(k).push(x)}if(g.size<2)continue;let c=W,t=W,h=u.filter(j=>j!==i);for(let s of g.values()){let [d,e]=f(s,h);c+=d;t+=e}tryIt(c,t,i)}return b};return f(v.rows,L.filter(i=>!v.asked.includes(i)))[2]},why:"Recursion compares every commitment and informative refresh using weighted gas, breaking ties by weighted refresh count. Reconstruction baseline and uncertain physical checks are common to all choices. Even four refreshes, a build and eight fully checked reconstructions cost only 74 operating gas."},
{reads:["interface","ledger","market","signals"],act:v=>{let f=(r,a)=>{let w=0,s=[0,0,0,0];for(let {n,w:t} of r){w+=t;for(let i=0;i<4;i++)s[i]+=2*t*n[i]}let b=[-(s[v.index]||0),0,'keep'];for(let i=0;i<4;i++){let c=6*w-s[i];if(c<b[0])b=[c,0,'build'+i]}for(let i of a){let m=new Map;for(let x of r){let k=x.n[i];if(!m.has(k))m.set(k,[]);m.get(k).push(x)}if(m.size<2)continue;let c=w,q=w;for(let g of m.values()){let [d,h]=f(g,a.filter(j=>j!==i));c+=d;q+=h}if(c<b[0]||c===b[0]&&q<b[1])b=[c,q,i]}return b};return f(v.rows,[0,1,2,3].filter(i=>!v.asked.includes(i)))[2]},why:"Exact weighted recursion compares every commitment and informative refresh, breaking gas ties by expected refreshes. Baseline reconstruction and uncertain physical checks are action-independent. Even with all checks, four reads, four refreshes and a build cost at most 78 gas including service."},
{reads:["interface","ledger","market","signals"],act:v=>{let L=[0,1,2,3],f=(r,u)=>{let W=r.reduce((s,x)=>s+x.w,0),g=i=>r.reduce((s,x)=>s+2*x.w*(x.n[i]||0),0),b=g(v.index),q=0,a='keep';for(let i of L){let z=g(i)-6*W;if(z>b){b=z;a='build'+i}}for(let i of u){let m=new Map;for(let x of r){let k=x.n[i];if(!m.has(k))m.set(k,[]);m.get(k).push(x)}if(m.size<2)continue;let z=-W,t=W,h=u.filter(j=>j!==i);for(let y of m.values()){let [c,d]=f(y,h);z+=c;t+=d}if(z>b||z===b&&t<q){b=z;q=t;a=i}}return [b,q,a]};return f(v.rows,L.filter(i=>!v.asked.includes(i)))[2]},why:"Exact weighted recursion maximizes savings after build and refresh costs, breaking ties by fewer expected refreshes. Physical checks are independent of the action. Even eight checked reconstructions, a build, four refreshes and four record reads cost at most 78 gas. Assumes the stated rows and weights are complete."},
{reads:["interface","ledger","market","signals"],act:v=>{let solve=(rows,left)=>{let W=0,s=[0,0,0,0];for(let {n,w} of rows){W+=w;for(let i of left.concat([])){}for(let i=0;i<4;i++)s[i]+=w*n[i]}let best=[-2*(s[v.index]||0),0,'keep'],take=(g,r,a)=>{if(g<best[0]||g===best[0]&&r<best[1])best=[g,r,a]};for(let i=0;i<4;i++)take(6*W-2*s[i],0,'build'+i);for(let i of left){let bins=new Map;for(let row of rows){let k=row.n[i];if(!bins.has(k))bins.set(k,[]);bins.get(k).push(row)}if(bins.size<2)continue;let g=W,r=W;for(let bin of bins.values()){let [x,y]=solve(bin,left.filter(j=>j!==i));g+=x;r+=y}take(g,r,i)}return best};return solve(v.rows,[0,1,2,3].filter(i=>!v.asked.includes(i)))[2]},why:"Optimize weighted expected gas recursively over all informative refreshes and commitments, breaking ties by expected refresh count. The reconstruction baseline and uncertain physical checks are common to all choices. Even four reads, four refreshes, a build and eight worst-case orders cost only 78 gas."},
{reads:["interface","ledger","market","signals"],act:v=>{let I=[0,1,2,3],solve=(R,A)=>{let W=0,N=[0,0,0,0];for(let {n,w} of R){W+=w;for(let i of I)N[i]+=w*n[i]}let best=[2*(N[v.index]||0),0,'keep'],choose=(s,q,a)=>{let d=s-best[0],e=1e-12*W;if(d>e||Math.abs(d)<=e&&q<best[1]-e)best=[s,q,a]};for(let i of I)choose(2*N[i]-6*W,0,'build'+i);for(let i of A){let G=new Map;for(let r of R){let k=r.n[i];if(!G.has(k))G.set(k,[]);G.get(k).push(r)}if(G.size<2)continue;let s=-W,q=W;for(let B of G.values()){let [x,y]=solve(B,A.filter(j=>j!==i));s+=x;q+=y}choose(s,q,i)}return best};return solve(v.rows,I.filter(i=>!v.asked.includes(i)))[2]},why:"Exact weighted recursion compares keeping, building and every informative refresh, breaking ties by expected refreshes. Matching saves 2 per order. Independent physical checks affect all actions equally. Even with four reads, four refreshes, a build and eight maximum-cost orders, gas is at most 78. Only numerical near-ties are uncertain."},
{reads:["interface","market","signals","ledger"],act:v=>{const solve=(rows,left)=>{let W=0,s=[0,0,0,0];for(const {n,w} of rows){W+=w;for(let i of left.concat(v.asked)){}for(let i=0;i<4;i++)s[i]+=w*n[i]}let best=[-2*(s[v.index]||0),0,'keep'];const offer=(g,r,a)=>{if(g<best[0]-1e-10*W||Math.abs(g-best[0])<=1e-10*W&&r<best[1])best=[g,r,a]};for(let i=0;i<4;i++)offer(6*W-2*s[i],0,'build'+i);for(let i of left){let m=new Map;for(let row of rows){let k=row.n[i];if(!m.has(k))m.set(k,[]);m.get(k).push(row)}if(m.size<2)continue;let g=W,r=W;for(let part of m.values()){let [x,y]=solve(part,left.filter(j=>j!==i));g+=x;r+=y}offer(g,r,i)}return best};return solve(v.rows,[0,1,2,3].filter(i=>!v.asked.includes(i)))[2]},why:"Compare every commitment and informative refresh recursively by weighted gas, breaking ties by weighted refresh count. Reconstruction baseline and independent checks are common to all policies. Even eight orders with every check, four refreshes and a build cost at most 74 operating gas. Only numerical near-ties are uncertain."}
]
function play(v,act){
 let g=0,q=0
 for(const row of v.rows){
  let state=v
  while(true){
   const a=act(structuredClone(state))
   if(ends.includes(a)){
    const i=a==='keep'?v.index:+a.at(-1)
    let base=state.asked.length+6*(a!=='keep')
    for(const j of lines)base+=row.n[j]*(i===j?1:3)
    assert(base+5*sum(row.n)<=96)
    g+=row.w*(2*base+sum(row.n))
    q+=row.w*state.asked.length
    break
   }
   assert(lines.includes(a)&&!state.asked.includes(a))
   state={...state,asked:state.asked.concat(a),rows:state.rows.filter(r=>r.n[a]===row.n[a])}
  }
 }
 return {g,q}
}
function evaluate(v){
 const W=mass(v),ref=oracle(v),old=oracle({...v,rows:[{n:v.old,w:1}]},0).a
 for(const r of readers){
  assert.deepEqual(play(v,r.act),{g:ref.g,q:ref.q})
  assert.deepEqual(play({...v,old:[0,0,0,0]},r.act),{g:ref.g,q:ref.q})
 }
 const perfect=sum(v.rows.map(row=>oracle({...v,rows:[row]},0).g))/(2*W)
 return [sum(v.rows.map(r=>r.w*cost(v,old,r.n)))/(2*W),oracle(v,0).g/(2*W),perfect+4,oracle(v,1).g/(2*W),ref.g/(2*W),perfect,ref.q/W,Number(ref.q>0)]
}
const total=rows=>rows[0].map((_,j)=>sum(rows.map(r=>r[j])))
for(const [i,r] of readers.entries()){
 assert(r.reads.length<=5&&r.reads.every(k=>Object.hasOwn(books(f.order[i]),k)))
 assert(r.act.toString().length<=2000)
}
const results=[]
for(const [arm,data] of Object.entries(packets)){
 const group=data.map(x=>{
  const v=parse(x),out=evaluate(v)
  console.log(arm,x[2],readers.map(r=>r.act(structuredClone(v))).join(','),out.join('/'))
  return out
 })
 results.push(total(group))
 console.log('sum',arm,total(group).join('/'))
}
console.log('sum all',total(results).join('/'))
// Post-study combinations of cancellations, arrivals, and edition changes.
const alt=['0000','8000','0800','0080','0008','2042','0215','5021','0304']
let tested=0
for(let i=0;i<alt.length;i++)for(let j=i+1;j<alt.length;j++)for(let k=j+1;k<alt.length;k++)
 for(const index of [-1,...lines]){
  evaluate(parse(['8000',index,alt[i]+' '+alt[j]+':2 '+alt[k]+':3']))
  tested++
 }
console.log('combined packets per reader',tested)
