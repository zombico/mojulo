function work(t,inventory,rows,left,read,set){
  const old=rows.map(r=>r[0]), [u,v,w]=old;
  const ties=inventory.filter(s=>((u>>s^u>>t)|(v>>s^v>>t)|(w>>s^w>>t))&1?false:true);
  let best=Infinity, plan=[];
  const count=new Uint8Array(8);
  // Each additional member of a group of size n adds n+1 inspections
  // across the batch. Avoid leaving groups beyond the relief limit.
  function offer(a,b,c,gas,i=-1,x=0,j=-1,y=0,custom=0){
    let score=100*gas+10*custom+(i>=0)+(j>=0);
    if(score>=best)return;
    if(left){
      count.fill(0);
      for(const s of inventory){
        const g=(a>>s&1)|((b>>s&1)<<1)|((c>>s&1)<<2);
        const n=++count[g];
        if(n>1)score+=100*n+(n>3?10000:0);
        if(score>=best)return;
      }
    }
    best=score;
    plan=i<0?[]:j<0?[[i,x]]:[[i,x],[j,y]];
  }
  if(ties.length<=3)offer(u,v,w,ties.length-1);
  if(best>100){
    const keys=[], remain=[];
    for(let m=1;m<16;m++){
      const x=(m&1?43690:0)^(m&2?52428:0)^(m&4?61680:0)^(m&8?65280:0);
      keys.push(x);
      remain.push(ties.filter(s=>!((x>>s^x>>t)&1)));
    }
    for(let i=0;i<3;i++){
      const a=old[(i+1)%3], b=old[(i+2)%3];
      for(let m=0;m<15;m++){
        const q=remain[m].length;
        if(q<=2)offer(a,b,keys[m],q,i,keys[m]);
      }
    }
    if(best>202){
      for(let r=0;r<3&&best>202;r++){
        const i=(r+1)%3,j=(r+2)%3;
        for(let m=0;m<14&&best>202;m++){
          for(let n=m+1;n<15;n++){
            const x=keys[m],y=keys[n];
            let ok=true;
            for(const s of remain[m]){
              if(s!==t&&!((y>>s^y>>t)&1)){ok=false;break;}
            }
            if(ok)offer(old[r],x,y,2,i,x,j,y);
          }
        }
      }
    }
    if(best>211){
      // Split each retained group evenly, separating t from its original ties.
      for(let i=0;i<3;i++){
        const a=old[(i+1)%3],b=old[(i+2)%3];
        const group=s=>(a>>s&1)|((b>>s&1)<<1);
        const slots=[0,0,0,0];
        for(const s of inventory)slots[group(s)]++;
        for(let g=0;g<4;g++)slots[g]>>=1;
        slots[group(t)]--;
        let x=1<<t;
        for(const s of inventory){
          const g=group(s);
          if(slots[g]>0&&!ties.includes(s)){
            x|=1<<s;
            slots[g]--;
          }
        }
        offer(a,b,x,2,i,x,-1,0,1);
      }
    }
  }
  // Even overwritten readings are valid observations for this job.
  let ports=255;
  for(const [key,byte] of rows)ports&=key>>t&1?byte:~byte;
  for(const [i,key] of plan){
    const byte=set(i,key);
    ports&=key>>t&1?byte:~byte;
  }
  while(ports&(ports-1)){
    const j=31-Math.clz32(ports&-ports);
    if(read(j)===t)return j;
    ports&=ports-1;
  }
  return 31-Math.clz32(ports);
}
