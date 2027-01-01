// The learner sees only inputs and the first terminal tick (zero if absent).
// It never receives the game book, event names, counter, threshold or clock.
export const budget=24
const fill=s=>s.repeat(Math.ceil(budget/s.length)).slice(0,budget)
const repeats=(n,f)=>Array.from({length:n},(_,i)=>f(i+1))
export const questions=[...new Set(['0','1',...repeats(6,n=>'1'+'0'.repeat(n)),
  ...repeats(6,n=>'11'+'0'.repeat(n)),...repeats(6,n=>'111'+'0'.repeat(n)),
  ...repeats(6,n=>'1'.repeat(n)+'0001001110')].map(fill))]
const candidates=repeats(4,n=>['total','streak','decay',...repeats(5,k=>'gap'+k)]
  .map(kind=>({kind,limit:n+1}))).flat()

export function predict({kind,limit},bits){
  let count=0,quiet=budget
  for(let i=0;i<bits.length;i++){
    if(bits[i]==='1'){
      if(!kind.startsWith('gap')||quiet>=Number(kind.slice(3)))count++
      quiet=0
    }else{
      quiet++
      if(kind==='streak')count=0
      if(kind==='decay')count=Math.max(0,count-1)
    }
    if(count>=limit)return i+1
  }
  return 0
}
function split(pool,bits){
  const bins={}
  for(const rule of pool){
    const stop=predict(rule,bits)
    bins[stop]=(bins[stop]??0)+1
  }
  return Math.max(...Object.values(bins))
}
export function discover(ask,method='partition',bank=questions){
  const left=[...bank],proof=[]
  let pool=candidates
  while(left.length && (pool.length>1 || method==='all')){
    let index=0
    if(method==='partition'){
      const scores=left.map(q=>split(pool,q))
      index=scores.indexOf(Math.min(...scores))
    }
    const [bits]=left.splice(index,1),stop=ask(bits)
    pool=pool.filter(r=>predict(r,bits)===stop)
    proof.push({bits,stop,remaining:pool.length})
    if(!pool.length)throw Error('No explanation fits')
  }
  if(pool.length!==1)throw Error('Insufficient evidence')
  return {rule:pool[0],proof,steps:proof.reduce((s,q)=>s+(q.stop||q.bits.length),0)}
}
