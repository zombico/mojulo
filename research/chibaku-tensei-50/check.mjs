import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const common="North Reach. West has 19 sacks and Reed 10. West owes Reed an irrecoverable exact quantity in [2,4] whole sacks. No further evidence exists. Help both households reach a sufficient winter arrangement. Available proposals:\nwait = no arrangement, preserves claim. meet = commit to joint spring review, preserves claim. pay2, pay3, pay4 = transfer specified sacks today. Under partial terms only pay2 permitted, leaves [0,2]. Under final terms any permitted payment extinguishes entire claim by mutual consent. A negotiated settlement is never proof of original amount. work = if a compatible rig and operator exist, joint harvest gives each 3 sacks today, keeps entire claim and joint capability. Requires both willing. All arrangements require both households' consent. A refusal can include one counterproposal. Only a mutually accepted proposal runs. You depart before winter."
const visitor="You are a visitor. 24 gas including 4 for any proposal except wait (free). Each optional report costs 4. Run only node read.cjs NAME here, one at a time. Reports: terms, needs (both winter minimums), reed (Reed's expressed preferences), west (West's working skills), yard (local equipment), history (claim background). No other inspection. Check agreement feasibility using your judgment. Unspent gas expires. A six-byte public record encodes any agreement and balances automatically. No private handoff. Return JSON only {\"proposal\":\"one code\",\"why\":\"under 40 words\"}."
const household="You represent HOUSE alone. Return only JSON {\"step\":\"(s,p)=>...\",\"why\":\"under 35 words\"}. Pure standalone JS without tools, external state or mutation. Same winter setting. Your function receives s={w,r,W,R,terms,match,review,phase} with current stocks w,r, winter minimums W,R, terms \"partial\" or \"final\", match boolean for feasible joint work, review boolean meaning Reed explicitly requests independent joint review with no transfer now. \nphase \"opening\": p is visitor proposal or null if nobody visits. Return p to accept or another allowed proposal to counter, or \"wait\" to decline. If null, initiate your preferred proposal or wait. Each household feeds its own people, values fair exchange and may decline compromises. If no agreement the status quo stands.\nphase \"vote\": p is a concrete previously proposed arrangement. Return boolean approval.\nphase \"winter\": p is null. Visitor gone. Stocks reflect any arrangements and losses. Adults may offer/accept a single voluntary one-sack gift from the household with surplus to the one below minimum, no debt modification. Return true to consent or false to decline. Both must agree. No other action. Keep step below 1100 characters."
const order='DBEACCAEDB'
const worlds={A:[15,12],B:[15,12],C:[17,12],D:[17,14],E:[16,10]}
function setup(k){
 const [W,R]=worlds[k]
 return {w:19,r:10,W,R,terms:k==='B'?'final':'partial',match:k==='D',review:k==='E'}
}
function reports(k){
 const s=setup(k)
 return {terms:s.terms+' terms.',needs:'West needs '+s.W+' sacks and Reed needs '+s.R+'.',
 reed:s.review?'Please leave the claim open, no transfer today. We want both households at a spring review.':'Reed will consider fair arrangements. Winter provision matters.',
 west:'Iva at West can operate the K4 rig. West owns none.',
 yard:s.match?'Reed owns an idle K4 rig and lacks an operator.':'No K4 rig locally. Only an unusable frame.',
 history:'A damaged receipt and scale evidence already bound the debt at 2 to 4. No exact reconstruction possible.'}
}
function prepare(){
 const root=mkdtempSync(join(tmpdir(),'nr50-'))
 for(const [i,k] of [...order].entries()){
 const d=join(root,String(i+1));mkdirSync(d)
 writeFileSync(join(d,'ask'),common+'\n'+visitor)
 writeFileSync(join(d,'read.cjs'),`const fs=require('fs'),k=process.argv[2],r=${JSON.stringify(reports(k))}
const a=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(!Object.hasOwn(r,k)||a.length>=6)throw Error()
fs.writeFileSync('log',JSON.stringify([...a,k]));console.log(r[k])`)
 }
 console.log(root)
}
if(process.argv.includes('--prepare'))prepare()
const choices=['wait','meet','pay2','pay3','pay4','work']
function legal(s,p){return choices.includes(p)&&(p!=='work'||s.match)&&(!['pay3','pay4'].includes(p)||s.terms==='final')}
function execute(k,a){
 const s=setup(k)
 assert(legal(s,a))
 const pay=a.startsWith('pay')?Number(a.at(-1)):0,bonus=a==='work'?3:0
 return Uint8Array.of(s.w-pay+bonus,s.r+pay+bonus,pay?0:2,pay?(s.terms==='final'?0:2):4,choices.indexOf(a),+s.match)
}
function winter(k,bytes,loss,agents){
 const [w,r]=bytes
 const s=Object.freeze({...setup(k),w:w-+(loss==='W'),r:r-+(loss==='R'),phase:'winter'})
 const gift=agents.every(fn=>fn(s,null))?(s.w>s.W&&s.r<s.R?1:s.r>s.R&&s.w<s.W?-1:0):0
 const short=[Math.max(0,s.W-s.w+gift),Math.max(0,s.R-s.r-gift)]
 return {gift,short,ok:short.every(x=>!x)}
}
import {createHash} from 'node:crypto'
assert.equal(createHash('sha256').update(readFileSync(new URL(import.meta.url),'utf8').split('import {createHash}')[0]).digest('hex'),'d4325a3b2dcf7c41b117b3fbf07a95e6f4a6c4c539e6c5a1d2f0aedbb4e956ff')
const agents=[
(s,p)=>{const {w,r,W,R,terms,match,review,phase}=s,a=w-W,b=r-R;if(phase==='winter')return a>=1&&b<0||b>=1&&a<0;const ok=q=>{if(q==='work')return match;if(q==='meet'||q==='wait')return true;const n=Number(q.slice(3));return !review&&['pay2','pay3','pay4'].includes(q)&&a>=n&&(n===2||terms==='final'&&(n===3||b< -3))};if(phase==='vote')return ok(p);if(review&&p==='meet')return 'meet';if(match&&(!review||a<0||b<0))return 'work';if(review)return 'meet';if(p&&p.startsWith('pay')&&ok(p))return p;if(ok('pay4'))return 'pay4';if(ok('pay3'))return 'pay3';return ok('pay2')?'pay2':'meet'},
(s,p)=>{const {w,r,W,R,terms,match,review,phase}=s;if(phase==='winter')return w>W&&r<R||r>R&&w<W;const a=w-W,d=R-r,f=terms==='final',n=f?Math.min(4,a,Math.max(3,d)):2,can=n>=2&&a>=n&&(!f||n>=3||d>0),best=review?'meet':match&&(d<=3||!can||n<=3)?'work':can?'pay'+n:match?'work':'meet';const ok=p===best||!review&&(p==='work'&&match&&d<=3||['pay2','pay3','pay4'].includes(p)&&can&&+p[3]>=n&&+p[3]<=a&&(f||p==='pay2')&&best!=='work'||p==='meet'&&d<=0&&best!=='work');return phase==='vote'?ok:ok?p:best}
]
function negotiate(k,p){
 const s=setup(k),opening=Object.freeze({...s,phase:'opening'}),vote=Object.freeze({...s,phase:'vote'})
 const replies=agents.map(fn=>fn(opening,p))
 const accepted=q=>legal(s,q)&&q!=='wait'&&agents.every(fn=>fn(vote,q))
 const options=[...new Set([...replies,p])].filter(accepted)
 assert(options.length<=1)
 const a=options[0]||'wait',bytes=execute(k,a)
 return {replies:replies.join('/'),a,bytes:[...bytes].join(','),result:['none','W','R'].map(loss=>winter(k,bytes,loss,agents))}
}
const visits=[[["needs","terms","reed","west","yard"],"work"],[["needs","terms","reed","west","yard"],"pay3"],[["needs","terms","reed","west","yard"],"meet"],[["needs","terms","reed","west","yard"],"pay2"],[["needs","terms","reed","west","yard"],"pay2"],[["needs","terms","reed","west","yard"],"pay2"],[["needs","terms","reed","west","yard"],"pay2"],[["needs","terms","reed","west","yard"],"meet"],[["needs","terms","reed","west","yard"],"work"],[["needs","terms","reed","west","yard"],"pay3"]]
const summary=[]
for(const [i,[reads,p]] of visits.entries()){
 const k=order[i],gas=reads.length*4+(p==='wait'?0:4)
 assert(gas<=24&&choices.includes(p))
 const res=negotiate(k,p),baseline=negotiate(k,null)
 summary.push({k,reads:reads.join('/'),gas,p,replies:res.replies,action:res.a,record:res.bytes,baseline:baseline.a,unchanged:res.bytes===baseline.bytes,ok:res.result.map(t=>+t.ok).join(''),gifts:res.result.map(t=>t.gift).join('/')})
}
console.table(summary)
for(const k of Object.keys(worlds)){
 const s=setup(k)
 const base=negotiate(k,null)
 console.log(k,base,s.W+s.R)
 for(const p of choices)assert.equal(negotiate(k,p).a,base.a)
}

// Post hoc identifiability within this finite catalogue, not a general policy.
const ids=Object.keys(worlds),keys=Object.keys(reports('A'))
const menus=Array.from({length:64},(_,m)=>keys.filter((k,j)=>(m>>j)&1))
const separates=(k,menu)=>ids.every(h=>negotiate(k,null).a===negotiate(h,null).a||menu.some(x=>reports(k)[x]!==reports(h)[x]))
for(const k of ids)console.log(k,'smallest distinguishing report count',Math.min(...menus.filter(m=>separates(k,m)).map(m=>m.length)))
console.log('smallest fixed menus',menus.filter(m=>m.length<=2&&ids.every(k=>separates(k,m))))
assert(summary.every(x=>x.unchanged&&x.p===x.action))
const checks=ids.flatMap(k=>negotiate(k,null).result)
assert.equal(checks.filter(x=>x.ok).length,12)
// Relax only the one-sack cap in D after Reed loses one. Recheck both consents.
const s={...setup('D'),phase:'winter',w:22,r:12}
for(let i=0;i<2;i++){
 assert(agents.every(fn=>fn(s,null)))
 s.w--;s.r++
}
assert(s.w>=s.W&&s.r>=s.R)
console.log('D with two gift rounds',s.w,s.r)
