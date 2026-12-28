function work(t,glyph,left,read,cut){
  let I=[0,1,2], J=[0,1,2,3,4,5,6,7],
      m=glyph.map(x=>x[0]), b=glyph.map(x=>x[1]),
      old=b.slice(), d=glyph.map(x=>x[2]), span=[0], valid=true;
  for(let i of I.slice().sort((i,j)=>d[i]-d[j])){
    if(span.includes(m[i])){
      m[i]=[2,4,9,8].find(x=>!span.includes(x));
      d[i]=1;
      valid=false;
    }
    span=span.concat(span.map(x=>x^m[i]));
  }
  let q=m.map(x=>27030>>(x&t)&1),
      bit=(x,j)=>x>>j&1,
      code=(a,j)=>I.reduce((v,i)=>v|(bit(a[i],j)^q[i])<<i,0),
      prev=J.map(j=>code(old,j)),
      full=valid&&new Set(prev).size===8;
  for(let gas=2;;gas--){
    let dirty=I.filter(i=>d[i]), fresh=I.filter(i=>!d[i]),
        c=J.filter(j=>fresh.every(i=>bit(b[i],j)===q[i]));
    if(c.length===1)return c[0];
    if(!gas)break;
    if(c.length===2&&(!dirty.length||!left||!full&&gas===1))
      return read(c[0])===t?c[0]:c[1];
    let score=i=>{
      let v=m[i]===9?1:0;
      if(!full)return v+5*Math.min(...[0,1].map(k=>c.filter(j=>bit(old[i],j)===k).length));
      if(dirty.length===2){
        let h=fresh[0], delta=b[h]^old[h], r=dirty.find(k=>k!==i);
        v+=4*(1-bit(delta,prev.indexOf(1<<r)));
        if(J.filter(j=>bit(delta,j)).length===2){
          let a=J.filter(j=>bit(delta,j));
          v+=3*(bit(old[i],a[0])^bit(old[i],a[1]));
        }
      }
      return v;
    };
    let i=dirty.sort((i,j)=>score(j)-score(i))[0];
    if(i===undefined){
      if(read(c[0])===t)return c[0];
      return c.length>2&&gas>1&&read(c[1])!==t?c[2]:c[1];
    }
    b[i]=cut(i,m[i]);d[i]=0;
  }
  let now=J.map(j=>code(b,j)), mask=I.reduce((v,i)=>d[i]?v:v|1<<i,0),
      c=J.filter(j=>!(now[j]&mask)), w=J.map(()=>0);
  if(full&&mask!==7){
    let groups=prev.map(x=>J.filter(j=>!((now[j]^x)&mask)));
    if(groups.every(g=>g.length===2)){
      for(let z=0;z<16;z++){
        let k=0, p=[];
        for(let i of J){
          let g=groups[i];
          if(p[i]!==undefined)continue;
          let h=prev.findIndex((x,j)=>j!==i&&!((x^prev[i])&mask));
          let u=bit(z,k++);
          p[i]=g[u];p[h]=g[u^1];
        }
        let seen=0,weight=1;
        for(let i of J)if(!bit(seen,i)){
          for(let j=i;!bit(seen,j);j=p[j])seen|=1<<j;
          weight*=6;
          if(p[i]===i)weight*=1.3;
        }
        w[p[prev.indexOf(0)]]+=weight;
      }
    }
  }
  let rate=j=>w[j]+(now[j]===0?0.2:0)+(prev[j]===0?0.1:0);
  return c.sort((i,j)=>rate(j)-rate(i))[0];
}
