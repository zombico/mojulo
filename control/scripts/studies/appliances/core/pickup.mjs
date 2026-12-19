// Contiguous lanes, one hub per group. Costs in capacity units times distance.
export function pickup(lanes,{bag,stop,policy='auto',carry=false,pitch=.8}){
 if(!lanes.length||!lanes.every(n=>Number.isFinite(n)&&n>=0)||![bag,stop,pitch].every(Number.isFinite)||bag<=0||pitch<=0||stop<0||!['central','single','auto'].includes(policy))throw Error('bad inputs')
 if(lanes.every(x=>!x))return {score:0,work:0,bags:0,groups:[]}
 const dp=[{score:0,groups:[],bags:0,work:0}]
 for(let end=1;end<=lanes.length;end++){
  for(let start=0;start<end;start++){
   if(!dp[start]||policy==='central'&&start)continue
   let vol=lanes.slice(start,end).reduce((s,x)=>s+x,0),bags=Math.ceil(vol/bag-1e-9)
   if(policy==='single'&&bags>1)continue
   let work=Infinity,hub
   for(let h=start;h<end;h++){
    let cost=0
    for(let j=start;j<end;j++)cost+=pitch*Math.abs(j-h)*lanes[j]
    if(cost<work){work=cost;hub=h}
   }
   let prev=dp[start],score=prev.score+work+stop*bag+(carry?0:bags*bag*2)
   if(!dp[end]||score<dp[end].score-1e-8)dp[end]={score,bags:prev.bags+bags,work:prev.work+work,groups:prev.groups.concat({start,end,hub,vol,bags})}
  }
 }
 if(!dp[lanes.length])return null
 if(carry)dp[lanes.length].bags=Math.ceil(lanes.reduce((a,b)=>a+b,0)/bag-1e-9)
 const result=dp[lanes.length]
 if(carry)result.score+=result.bags*bag*2
 return result
}
