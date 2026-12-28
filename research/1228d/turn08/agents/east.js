function work(t,inventory,rows,left,read,set){
  const keys=rows.map(r=>r[0]), bytes=rows.map(r=>r[1]);
  function code(s){
    return (keys[0]>>s&1) | (keys[1]>>s&1)*2 | (keys[2]>>s&1)*4;
  }
  let ports=255;
  function narrow(k,b){ports &= k>>t&1 ? b : ~b}
  function finish(){
    while(ports){
      const j=31-Math.clz32(ports & -ports);
      ports &= ports-1;
      if(!ports || read(j)===t)return j;
    }
  }
  for(let i=0;i<3;i++)narrow(keys[i],bytes[i]);
  if(!left && !(ports & (ports-1) & ((ports & (ports-1))-1)))return finish();

  const original=code(t), tied=inventory.filter(s=>code(s)===original);
  const supply=[];
  for(let m=1;m<=15;m++){
    let k=0;
    if(m&1)k^=43690;
    if(m&2)k^=52428;
    if(m&4)k^=61680;
    if(m&8)k^=65280;
    supply.push(k);
  }
  for(const k of keys)if(!supply.includes(k))supply.push(k);

  let best=Infinity, plan=[];
  const sizes=new Uint8Array(8), cost=[0,0,0,2,5,100,200,300,400,500];
  function consider(i,x,j,y,gas,custom){
    const tag=code(t);
    let n=0;
    for(const s of tied)if(code(s)===tag)n++;
    if(n+gas>3)return;
    // A triple takes five inspections in expectation across its three jobs.
    let score=gas*3+(n===3?5:3*(n-1));
    if(left){
      sizes.fill(0);
      for(const s of inventory)sizes[code(s)]++;
      for(let h=0;h<8;h++)score+=3*cost[sizes[h]];
    }
    score=score*10+(custom?4:0)+(i>=0?1:0)+(j>=0?1:0);
    if(score<best){
      best=score;
      plan=i<0?[]:j<0?[[i,x]]:[[i,x],[j,y]];
    }
  }
  consider(-1,0,-1,0,0,false);
  if(!best)return finish();
  for(let i=0;i<3;i++){
    const a=keys[i];
    for(const x of supply)if(x!==a){
      keys[i]=x;
      consider(i,x,-1,0,1,false);
    }
    keys[i]=a;
  }
  if(best>62){
    for(let i=0;i<3;i++){
      const a=keys[i];
      for(let j=i+1;j<3;j++){
        const b=keys[j];
        for(let p=0;p<supply.length;p++){
          const x=supply[p];
          if(x===a || x===b)continue;
          keys[i]=x;
          for(let q=p+1;q<supply.length;q++){
            const y=supply[q];
            if(y===a || y===b)continue;
            keys[j]=y;
            consider(i,x,j,y,2,false);
            if(best===62)break;
          }
          if(best===62)break;
        }
        keys[j]=b;
        keys[i]=a;
      }
      // Balance each class of the two retained rows while separating
      // the target from everyone tied with it on the original display.
      if(best>62){
        keys[i]=0;
        const groups=Array.from({length:8},()=>[]);
        for(const s of inventory)groups[code(s)].push(s);
        let x=0;
        for(const group of groups){
          let count=group.length>>1;
          if(group.includes(t)){
            x|=1<<t;
            count--;
          }
          for(const s of group)if(count>0 && !tied.includes(s)){
            x|=1<<s;
            count--;
          }
        }
        keys[i]=x;
        consider(i,x,-1,0,2,true);
        keys[i]=a;
      }
      if(best===62)break;
    }
  }
  for(const [i,x] of plan)narrow(x,set(i,x));
  return finish();
}
