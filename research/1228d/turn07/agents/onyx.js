function work(t,glyph,left,read,cut){
  const ports=[0,1,2,3,4,5,6,7], rows=[0,1,2],
    p=(x,m)=>0x6996>>(x&m)&1,
    bit=(b,j)=>b>>j&1,
    g=glyph.map(r=>r.slice()),
    fits=(r,j,x)=>bit(r[1],j)==p(x,r[0]),
    old=(j,x)=>glyph.every(r=>fits(r,j,x));
  let n=2, a, changed=false;
  while(true){
    a=ports.filter(j=>g.every(r=>r[2]||fits(r,j,t)));
    if(a.length<=1)return a[0]??0;
    let d=rows.filter(i=>g[i][2]), clean=rows.filter(i=>!g[i][2]);
    if(a.length<=n+1 && (!left||!d.length||n==1)){
      a.sort((j,k)=>Number(old(k,t))-Number(old(j,t)));
      while(a.length>1){
        let j=a.shift();
        if(read(j)==t)return j;
      }
      return a[0];
    }
    if(!n)break;
    if(n==1 && d.length==2 && !changed){
      let h=a.filter(j=>old(j,t));
      if(h.length==1){
        let j=h[0], x=read(j);
        if(x==t)return j;
        let q=a.filter(k=>k!=j);
        return q.find(k=>old(k,x))??q[0];
      }
    }
    let best=-1e6,i,m;
    for(let r of (d.length?d:rows)){
      let span=[0];
      for(let s of clean)if(s!=r)span.push(...span.map(x=>x^g[s][0]));
      if(!d.length&&!span.includes(g[r][0]))continue;
      for(let b=1;b<16;b++){
        if(span.includes(b))continue;
        let score=[2,4,9].includes(b)?3:0;
        if(g[r][0]==b){
          score+=40;
          let group=a.filter(j=>fits(g[r],j,t));
          score-=3*group.length;
          if(!group.length)score-=12;
          for(let s of d)if(r!=s&&g[s][0]!=b){
            let count=group.filter(j=>fits(g[s],j,t)).length;
            if(count==1)score+=4;
          }
        }
        if(score>best){best=score;i=r;m=b}
      }
    }
    if(i===undefined)break;
    let y=cut(i,m);
    changed=changed||m!=g[i][0]||y!=g[i][1];
    g[i]=[m,y,0];
    n--;
  }
  const code=(j,before)=>g.reduce((v,r,i)=>v|(r[2]?0:
    bit(before?glyph[i][1]:r[1],j)<<i),0);
  let best=-1, ans=a[0];
  for(let j of a){
    let v=code(j,true), w=code(j,false);
    let s=v==w?(old(j,t)?20:0):2;
    if(v!=w){
      for(let k of ports)if(old(k,t)&&code(k,false)!=w)
        s+=code(k,false)==v?8:3;
      for(let r of g)if(r[2]&&fits(r,j,t))s++;
    }
    if(s>best){best=s;ans=j}
  }
  return ans;
}
