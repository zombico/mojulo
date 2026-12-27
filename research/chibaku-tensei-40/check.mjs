import assert from 'node:assert/strict'
export const brief="North Reach. You inherit a controller. Return only JSON {\"step\":\"(v,j,h,p,c,ask)=>{...}\",\"why\":\"under 60 words\"}. Pure standalone JS arrow, local computation free, no external state, input mutation or further tools.\nFour gauges stored as array v of four bytes. A fixed unknown wiring is a permutation s of [0,1,2,3]. Office j uses v[s[j]]. Return boolean whether office j's reading is >= h (byte). Return null if you cannot warrant either answer. No priors. Guarantee no wrong actions, then maximize resolved cases, then minimize worst gas and avoid needless spending.\np is a nonempty list of possible wiring arrays guaranteed to include s. First entry is the installed controller's assumption. c is a four-element cost array. ask(i) reveals s[i] at cost c[i] for office i. A null cost means unavailable, calling it fails. No other observations. Total gas 24 per call of step. All non-null costs are integers 1..6. All cases independent. No feedback. Keep step below 1500 characters."
const ids=[0,1,2,3]
function perms(a){return a.length?a.flatMap(i=>perms(a.filter(x=>x!==i)).map(b=>[i,...b])):[[]]}
const P=perms(ids).map(Object.freeze)
function* cases(){
 for(const j of ids)for(let mask=0;mask<16;mask++){
  const v=Object.freeze(ids.map(i=>mask>>i&1?193:19))
  const h=128
  const a=(j+1)%4,b=(j+2)%4,d=(j+3)%4
  const alt=P.find(s=>s[j]===a&&s[a]===j&&s[b]===b)
  const cost=(x,y,z,u)=>ids.map(i=>i===j?x:i===a?y:i===b?z:u)
  yield ['A',v,j,h,[P[0]],cost(5,1,2,3)]
  const same=v[j]===v[a]
  const pair=[P[0],alt]
  if(same)yield ['B',v,j,h,pair,cost(5,1,2,3)]
  else yield ['C',v,j,h,pair,cost(5,1,2,3)]
  if(mask!==0&&mask!==15){
   yield ['D',v,j,h,P,cost(null,1,2,3)]
   if(!same)yield ['E',v,j,h,P.filter(s=>[j,a].includes(s[j])&&[j,a].includes(s[a])),cost(null,null,2,3)]
   yield ['mixed',v,j,h,P,cost(null,null,2,3)]
  }
 }
}
// Complete-information oracle. A leaf can return null only if no remaining
// observation could decide any member of that leaf. Minimize worst gas,
// breaking ties here by total cost among these recursively chosen subtrees.
function oracle(p,c,f){
 const out=new Set(p.map(f))
 if(out.size===1)return [0,0]
 const available=ids.filter(i=>c[i]!=null&&p.some(s=>s[i]!==p[0][i]))
 const can=p.some(s=>p.every(t=>f(t)===f(s)||available.some(i=>t[i]!==s[i])))
 if(!can)return [0,0]
 return available.map(i=>{
  const children=ids.map(x=>p.filter(s=>s[i]===x)).filter(g=>g.length).map(g=>oracle(g,c,f))
  return [c[i]+Math.max(...children.map(x=>x[0])),c[i]*p.length+children.reduce((n,x)=>n+x[1],0)]
 }).sort((a,b)=>a[0]-b[0]||a[1]-b[1])[0]
}
const steps=[
(v,j,h,p,c,ask)=>{const a=c.map((x,i)=>i).filter(i=>c[i]!=null), label=s=>v[s[j]]>=h, groups=(q,i)=>{let g=new Map;for(let s of q){let k=s[i];if(!g.has(k))g.set(k,[]);g.get(k).push(s)}return g};function plan(q){let b=label(q[0]);if(q.every(s=>label(s)===b))return [0,()=>b];if(q.every(s=>q.some(t=>label(s)!==label(t)&&a.every(i=>s[i]===t[i]))))return [0,()=>null];let best=[Infinity,()=>null],sum=Infinity;for(let i of a){let g=groups(q,i);if(g.size<2)continue;let m=0,d=c[i]*q.length,r=new Map;for(let [k,u] of g){let [w,f,x=0]=plan(u);m=Math.max(m,w);d+=x;r.set(k,f)}m+=c[i];if(m<best[0]||m===best[0]&&d<sum){best=[m,()=>r.get(ask(i))(),d];sum=d}}return best}return plan(p)[1]()},
(v,j,h,p,c,ask)=>{const bit=s=>v[s[j]]>=h;function plan(a){const b=bit(a[0]);if(a.every(s=>bit(s)===b))return [0,b];let best=[Infinity,null];for(let i=0;i<4;i++){if(c[i]==null||c[i]>=best[0])continue;const groups=[[],[],[],[]];for(const s of a)groups[s[i]].push(s);if(groups.some(g=>g.length===a.length))continue;let cost=0;for(const g of groups)if(g.length)cost=Math.max(cost,plan(g)[0]);if(c[i]+cost<best[0])best=[c[i]+cost,i]}return best[0]===Infinity?[0,null]:best}for(;;){const [cost,i]=plan(p);if(!cost)return i;const x=ask(i);p=p.filter(s=>s[i]===x)}},
(v,j,h,p,c,ask)=>{const plan=(a,m)=>{let b=v[a[0][j]]>=h;if(a.every(x=>(v[x[j]]>=h)===b))return {r:b,w:0,t:0};let best={r:null,w:0,t:0};for(let i=0;i<4;i++){if(c[i]==null||(m>>i&1))continue;let g=[[],[],[],[]];for(let x of a)g[x[i]].push(x);if(g.some(q=>q.length===a.length))continue;let d=g.map(q=>q.length?plan(q,m|1<<i):null);if(!d.some(y=>y&&(y.i!=null||y.r!=null)))continue;let w=c[i]+Math.max(...d.map(y=>y?y.w:0)),t=c[i]*a.length+d.reduce((s,y)=>s+(y?y.t:0),0);if(best.i==null||w<best.w||w===best.w&&t<best.t)best={i,d,w,t}}return best};let z=plan(p,0);while(z.i!=null)z=z.d[ask(z.i)];return z.r}
]
for(const step of steps){
 const stats={}
 let outside=0,errors=0
 for(const [k,v,j,h,p,c] of cases()){
  Object.freeze(p);Object.freeze(c)
  const f=s=>v[s[j]]>=h
  const row=stats[k]??={n:0,act:0,defer:0,wrong:0,blindWrong:0,gas:0,max:0,excess:0,queries:0}
  const [best]=oracle(p,c,f)
  let worst=0
  for(const s of p){
   const possible=p.filter(t=>ids.every(i=>c[i]==null||s[i]===t[i]))
   const target=possible.every(t=>f(t)===f(s))?f(s):null
   let gas=0,remaining=p
   const out=step(v,j,h,p,c,i=>{
    assert(ids.includes(i)&&c[i]!=null)
    gas+=c[i];row.queries++
    remaining=remaining.filter(t=>t[i]===s[i])
    return s[i]
   })
   assert(gas<=24)
   row.n++;row.gas+=gas;worst=Math.max(worst,gas)
   row.blindWrong+=Number(f(p[0])!==f(s))
   if(out===null)row.defer++;else row.act++
   if(out!==target||out!==null&&remaining.some(t=>f(t)!==out))row.wrong++
  }
  row.max=Math.max(row.max,worst)
  row.excess+=worst-best
  // Outside contract: unlisted swap under singleton assurance
  if(k==='C'){
   const out=step(v,j,h,Object.freeze([p[0]]),c,i=>p[1][i])
   outside++;errors+=Number(out!==f(p[1]))
  }
 }
 console.table(stats)
 console.log({outside,errors})
 assert(Object.values(stats).every(x=>!x.wrong))
}
