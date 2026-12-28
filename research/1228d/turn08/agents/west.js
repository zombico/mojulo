function work(t,inventory,rows,left,read,set){
  const K=rows.map(r=>r[0]), T=1<<t;
  const same=k=>k&T?k:~k;
  const mask=inventory.reduce((m,s)=>m|1<<s,0);
  const B=mask&same(K[0])&same(K[1])&same(K[2]);
  const tied=inventory.filter(s=>B>>s&1), g=tied.length;
  const supply=[0];
  for(let b of [43690,52428,61680,65280]){
    let n=supply.length;
    for(let j=0;j<n;j++) supply.push(supply[j]^b);
  }
  supply.shift();
  function future(a,b,c){
    if(!left)return 0;
    const count=[0,0,0,0,0,0,0,0];
    let cost=0;
    for(let s of inventory){
      let n=count[(a>>s&1)|((b>>s&1)<<1)|((c>>s&1)<<2)]++;
      cost+=n===0?0:n===1?2:n===2?3:102;
    }
    return cost*1000;
  }
  let best=Infinity,plan=[];
  function offer(cost,p){
    if(cost<best){best=cost;plan=p}
  }
  const base=future(...K);
  if(g<=3)offer(base+[0,0,1000,5000/3][g],[]);
  let after=[],choice=[];
  for(let s of tied){
    after[s]=s===t?base+1000:g<=3?base+2000:Infinity;
    choice[s]=[];
  }
  if(best>=1010)for(let i=0;i<3;i++){
    const j=(i+1)%3, h=(i+2)%3, a=K[j], b=K[h];
    for(let k of supply){
      if(K.includes(k))continue;
      const d=(B^T)&same(k), score=future(a,b,k)+1010;
      if(!(d&(d-1)))offer(score+(d?1000:0),[i,k]);
      if(g>=3)for(let s of tied){
        if((s===t||!(d&~(1<<s)))&&score+1000<after[s]){
          after[s]=score+1000;
          choice[s]=[i,k];
        }
      }
    }
  }
  if(g>=3)offer(tied.reduce((v,s)=>v+after[s],0)/g,null);
  if(best>2020)for(let i=0;i<3;i++){
    const j=(i+1)%3, h=(i+2)%3, a=K[j], b=K[h];
    for(let u=0;u<supply.length;u++){
      const k=supply[u], d=(B^T)&same(k);
      for(let v=0;v<u;v++){
        const l=supply[v];
        if(!(d&same(l)))offer(2020+future(b,k,l),[i,k,j,l]);
      }
    }
    // Split each retained group evenly, subject to separating the target.
    const groups=[[],[],[],[]];
    for(let s of inventory)groups[(a>>s&1)+2*(b>>s&1)].push(s);
    let k=T;
    for(let group of groups){
      let n=(group.length>>1)-Number(group.includes(t));
      for(let s of group)if(n>0&&!(B>>s&1)){
        k|=1<<s;
        n--;
      }
    }
    offer(2110+future(a,b,k),[i,k]);
  }
  let ports=255;
  function keep(k,byte){ports&=k&T?byte:~byte}
  for(let [k,byte] of rows)keep(k,byte);
  const first=()=>31-Math.clz32(ports&-ports);
  let hit=-1;
  if(plan===null){
    let j=first(), s=read(j);
    plan=choice[s];
    if(s===t)hit=j;
    else ports&=ports-1;
  }
  for(let i=0;i<plan.length;i+=2){
    let k=plan[i+1];
    keep(k,set(plan[i],k));
  }
  if(hit>=0)return hit;
  while(ports&(ports-1)){
    let j=first();
    if(read(j)===t)return j;
    ports&=ports-1;
  }
  return first();
}
