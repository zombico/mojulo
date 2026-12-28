function work(t,glyph,left,read,cut){
  // Preserve a basis of the original questions and favor short permutations when a row remains uncertain.
  const ports=[0,1,2,3,4,5,6,7], count=x=>{
    let n=0; for(;x;x&=x-1)n++; return n
  }, valid=m=>(m>>3)==(m&1);
  let rows=glyph.map(([m,b,f],i)=>({i,m,b,f,d:0}));
  for(let r of rows)for(let s of rows)
    if(s!=r&&valid(s.m)&&s.m!=r.m)r.d+=Math.abs(4-count(r.b^s.b));
  let basis=[],span=[0],spare=[];
  function add(r){
    basis.push(r);
    span=span.concat(span.map(m=>m^r.m))
  }
  for(let r of rows.sort((a,b)=>a.f-b.f||a.d-b.d))
    if(valid(r.m)&&!span.includes(r.m))add(r);
    else spare.push(r.i);
  let intact=!spare.length;
  for(let m of [2,4,9])if(!span.includes(m))add({i:spare.pop(),m,b:0,f:1});
  const code=v=>basis.reduce((a,r,k)=>a|((count(v&r.m)&1)<<k),0),
    map=()=>ports.map(j=>basis.reduce((a,r,k)=>a|(((r.b>>j)&1)<<k),0));
  let x=code(t), old=map(), full=intact&&new Set(old).size==8;
  for(let k=2;k>=1;k--){
    let r=basis[k];
    if(!r.f)continue;
    let before=r.b;
    r.b=cut(r.i,r.m);
    if(k==2&&basis[0].f&&full){
      let diff=ports.filter(j=>((before^r.b)>>j)&1);
      if(!diff.length||(!left&&diff.length==2)){
        let p=old.slice();
        if(diff.length){
          let [a,b]=diff;
          [p[a],p[b]]=[p[b],p[a]]
        }
        let j=p.indexOf(x), y=code(read(j));
        return p.indexOf(y)
      }
    }
  }
  let now=map(), pair=ports.filter(j=>(now[j]>>1)==(x>>1));
  if(!pair.length)return Math.max(0,now.indexOf(x));
  if(!basis[0].f||pair.length==1)return now.includes(x)?now.indexOf(x):pair[0];
  if(!full){
    let score=j=>4*(now[j]==x)+(old[j]>>1==x>>1);
    return pair.sort((a,b)=>score(b)-score(a))[0]
  }
  let group=ports.map(j=>now[j]>>1), sums=ports.map(()=>0);
  for(let bits=0;bits<16;bits++){
    let v=group.map((g,j)=>2*g+(((bits>>g)&1)^(group.indexOf(g)!=j)));
    let seen=0,cycles=0;
    for(let j of ports)if(!(seen&(1<<j))){
      cycles++;
      let i=j;
      while(!(seen&(1<<i))){
        seen|=1<<i;
        i=old.indexOf(v[i])
      }
    }
    let j=v.indexOf(x);
    if(j>=0)sums[j]+=12**cycles
  }
  return pair.sort((a,b)=>sums[b]-sums[a]||(now[b]==x)-(now[a]==x))[0]
}
