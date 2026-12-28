function act({targets,lead,gas,log}) {
  const d=lead-4, steps=x=>Math.ceil(Math.abs(x)/4);
  if(gas<=1 || !d || !targets.length) return 'ship';
  const ids=Array.from({length:9},(_,i)=>i), wanted=i=>targets.includes(i);
  const residual=ids.map(i=>wanted(i)?d:0), seen=new Set(), groups=[];
  for(const {cmd,result} of log) {
    const [op,idx,delta]=cmd.split(' ');
    if(op==='ship') return 'ship';
    if(op==='trace'||op==='push') {
      if(!seen.has(+idx)) groups.push(result);
      for(const i of result) seen.add(i);
    }
    if(op==='push'||op==='trim') for(const i of result) residual[i]-=+delta;
  }
  const moves=[], add=(op,i,x)=>{
    while(x) {
      const v=Math.sign(x)*Math.min(4,Math.abs(x));
      moves.push(op+' '+i+' '+v);
      x-=v;
    }
  };
  for(const g of groups) {
    const cost=x=>steps(x)+g.reduce((s,i)=>s+steps(residual[i]-x),0);
    let best=0;
    for(const i of g) {
      const r=residual[i];
      for(let j=-3;j<=3;j++) if(cost(r+j)<cost(best)) best=r+j;
    }
    add('push',g[0],best);
    for(const i of g) add('trim',i,residual[i]-best);
  }
  const pending=targets.filter(i=>!seen.has(i)&&residual[i]);
  if(!pending.length) return moves[0]||'ship';
  const count=pending.length, other=ids.filter(i=>!seen.has(i)&&!pending.includes(i)).length;
  const available=gas-1-moves.length, need=pending.reduce((s,i)=>s+steps(residual[i]),0);
  const affinity=i=>pending.reduce((s,j)=>s+(i%3===j%3)+(Math.floor(i/3)===Math.floor(j/3)),0);
  const i=pending.slice().sort((a,b)=>affinity(b)-affinity(a)||a-b)[0];
  const push='push '+i+' '+Math.sign(d)*Math.min(4,Math.abs(d));
  if(count>1 && available<need) return push;
  if(count>1 && available>=need+other && (other===0 || count>=other+3)) return push;
  if(count>=3 && available>need && (count>=4 || steps(d)>1)) return 'trace '+i;
  if(moves.length) return moves[0];
  add('trim',i,residual[i]);
  return moves[0];
}
