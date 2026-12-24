import {createClocks} from '../../control/lib/world/clocks.js'
import assert from 'node:assert/strict'
export const shops=['reed','kite'], shapes=['ferry','tower','quay']
export function done({print:p,card:c}){
  return p[c.lead]>=6 && shapes.every(k=>k===c.lead||p[k]<=p[c.lead]-2)
    && p.quay>=2 && p.wash===c.mood && p.rig && p.wick
}
export function sheet({ferry=4,tower=4,quay=4,wash='warm',rig=true,wick=true,credit=10,
  lead='ferry',mood='warm',bad='reed',clear=true}={}){
  return {print:{ferry,tower,quay,wash,rig,wick},credit,card:{lead,mood},
    book:[...shops,...shops].map(code=>({code,result:clear&&code===bad?'miss':'hit'})),receipts:[]}
}
export function play(fn,input,{bad='reed',limit=Infinity,waive=false,pattern='001',plan=null}={}){
  const s=structuredClone(input),calls=[]
  const clock=createClocks({owner:{snapshot:()=>({revision:1})},initial:s.print,step:()=>assert.fail(),spacing:0})
  const m=clock.open()
  let presses=0,waste=0,invalid=false
  while(s.credit>=2){
    const request=plan ? plan[calls.length]??[] : fn(structuredClone(s))
    if(!Array.isArray(request)||request.length+1>s.credit||
      !request.every(k=>[...shops,...shapes,'wash','rig','wick'].includes(k))){invalid=true;break}
    if(!request.length)break
    const orders=request.slice(0,limit),before={...s.print},cost=orders.length+Number(!(waive&&request.length>limit))
    calls.push(request)
    clock.think(cost)
    s.credit-=cost
    const results=orders.map(k=>{
      if(k===bad && pattern[presses++%pattern.length]==='0')return 'miss'
      const key=shops.includes(k)?s.card.lead:k
      const v=shops.includes(k)?Math.min(10,before[key]+3):shapes.includes(k)?Math.max(0,before[k]-2):k==='wash'?s.card.mood:true
      if(s.print[key]===v)waste++
      s.print[key]=v
      return 'hit'
    })
    s.receipts.push({orders,results,before})
  }
  const close=clock.close()
  assert.equal(close.start,close.end)
  assert.equal(close.revision,m.revision)
  assert.equal(close.work,1+input.credit-s.credit)
  assert.deepEqual(clock.read().state,input.print)
  return {ok:!invalid&&done(s),invalid,calls,spent:input.credit-s.credit,waste,end:s}
}
// Independent lower bound attained with the known reliable press. Enumerate lift
// count, minimum trims and minimum deliveries. Only one write per field per round.
export function minimum({print:p,card:c}){
  let best=Infinity
  for(let n=0;n<=4;n++){
    const lead=Math.min(10,p[c.lead]+3*n)
    if(lead<6) continue
    const counts=[n,+!p.rig,+!p.wick,+(p.wash!==c.mood)]
    for(const k of shapes)if(k!==c.lead)counts.push(Math.max(0,Math.ceil((p[k]-lead+2)/2)))
    best=Math.min(best,Math.max(...counts)+counts.reduce((a,b)=>a+b))
  }
  return best
}
