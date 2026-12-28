// Reference Catapult for the finite handoff only. Never reveals the truth values.
// Price a yes/no clarification against buying evidence now. Enumerate partitions
// including unbalanced questions. Each leaf can choose its own stopping point.
import {frontier} from './frontier.mjs'
export function guide(possible='RVPS',gas=6,price=1){
  if(!/^[RVPS]+$/.test(possible)||new Set(possible).size!==possible.length||
    !Number.isInteger(gas)||gas<0||!Number.isInteger(price)||price<0)throw Error('Bad planner input')
  const memo=new Map()
  function plan(n,g){
    const key=n+':'+g
    if(memo.has(key))return memo.get(key)
    const {top,best}=frontier(n,Math.min(g,12))
    let choice={possible:n,gas:g,value:top,sets:best}
    if(g>=price&&n.length>1){
      for(let bits=1;bits<(1<<n.length)-1;bits+=2){
        const part=keep=>[...n].filter((_,i)=>Boolean(bits&(1<<i))===keep).join('')
        const yes=plan(part(true),g-price),no=plan(part(false),g-price)
        const value=(yes.value*yes.possible.length+no.value*no.possible.length)/n.length
        if(value>choice.value)choice={possible:n,gas:g,value,ask:yes.possible,yes,no}
      }
    }
    memo.set(key,choice)
    return choice
  }
  return plan(possible,gas)
}
if(import.meta.main){
  const [node='RVPS',gas='6',price='1']=process.argv.slice(2)
  console.log(JSON.stringify(guide(node,Number(gas),Number(price)),null,2))
}
