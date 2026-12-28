function work(t,inventory,rows,left,read,set){
  let ports=255;
  function match(k,b){ports &= (k>>t)&1 ? b : ~b}
  for(const [k,b] of rows)match(k,b);
  function inspect(gas){
    for(;;){
      let j=31-Math.clz32(ports&-ports);
      ports&=ports-1;
      if(!ports||!gas||read(j)===t)return j;
      gas--;
    }
  }
  let keys=rows.map(r=>r[0]);
  let tied=inventory.filter(s=>keys.every(k=>!(((k>>s)^(k>>t))&1)));
  if(!left&&tied.length<=2)return inspect(2);
  let supply=[0];
  for(let k of [43690,52428,61680,65280])supply.push(...supply.map(x=>x^k));
  supply=supply.filter(k=>k&&!keys.includes(k));
  let best=Infinity,plan=[],remain=0;
  let counts=new Uint8Array(8);
  // Charge future inspections for each port in a tied group.
  function tryPlan(i=-1,a=0,j=-1,b=0,extra=0){
    let writes=(i>=0)+(j>=0),gas=writes+extra;
    let n=-1;
    for(let s of tied){
      if(!((((a>>s)^(a>>t))|((b>>s)^(b>>t)))&1))n++;
    }
    if(n+gas>2)return;
    let score=10*(gas+n)+writes+3*extra;
    if(score>=best)return;
    if(left){
      let x=i===0?a:keys[0],y=i===1?a:j===1?b:keys[1],z=i===2?a:j===2?b:keys[2];
      counts.fill(0);
      for(let s of inventory){
        let c=++counts[(x>>s&1)|((y>>s&1)<<1)|((z>>s&1)<<2)];
        if(c>3)return;
        if(c>1)score+=10*c;
        if(score>=best)return;
      }
    }
    best=score;
    remain=2-gas;
    plan=writes===2?[[i,a],[j,b]]:writes?[[i,a]]:[];
  }
  tryPlan();
  if(best>11){
    for(let i=0;i<3&&best>11;i++)for(let a of supply)tryPlan(i,a);
  }
  if(best>22&&left){
    for(let i=0;i<2&&best>22;i++)for(let j=i+1;j<3;j++)
      for(let a of supply)for(let b of supply)if(a<b)tryPlan(i,a,j,b);
  }
  if(best>24){
    for(let i=0;i<3;i++){
      let x=keys[(i+1)%3],y=keys[(i+2)%3];
      let groups=[[],[],[],[]],a=0;
      for(let s of inventory)groups[(x>>s&1)|((y>>s&1)<<1)].push(s);
      for(let g of groups){
        let half=g.length>>1;
        if(g.includes(t)){
          a|=1<<t;
          for(let s of g)if(half>1&&!tied.includes(s)){
            a|=1<<s;
            half--;
          }
        }else for(let q=0;q<half;q++)a|=1<<g[q];
      }
      tryPlan(i,a,-1,0,1);
    }
  }
  if(best===Infinity)plan=[[0,1<<t]];
  for(let [i,k] of plan)match(k,set(i,k));
  return inspect(remain);
}
