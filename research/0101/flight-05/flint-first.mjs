export default function flint(o) {
  const {me:m,allies,enemies,sub,add,unit,dot,dist,intercept}=o;
  const team=[m,...allies];
  function window(a,e) {
    const d=dist(a.p,e.p);
    const ray=unit(sub(add(e.p,e.v,d/900),a.p));
    const ang=Math.acos(Math.max(-1,Math.min(1,dot(a.f,ray))));
    const closure=dot(sub(a.v,e.v),ray);
    const range=d-closure*(ang/1.4+0.32);
    const lost=closure>0 && range<60 && ang>.22;
    return {d,ang,closure,cost:ang*1.35+Math.abs(d-340)/1000+(lost?1.4:0)};
  }
  let best=Infinity, pick, view;
  for (const e of enemies) {
    const w=window(m,e);
    let health=0,ready=0;
    for (const a of team) {
      const v=window(a,e);
      const side=dot(sub(a.p,e.p),e.f)>0?0:1;
      health+=(e.hp+e.shield[side])/team.length;
      ready+=Math.max(0,1-v.cost/2);
    }
    const score=w.cost+health/(m.max+m.cap)*1.8-.48*ready
      -(e.id===m.target?.26:0)+e.id*.003;
    if(score<best){best=score;pick=e;view=w}
  }
  const {ang,d,closure}=view;
  const weak=m.hit<1.1 && (Math.min(...m.shield)<m.cap*.34 || m.hp<m.max*.62);
  const tracking=ang<.2;
  const throttle=ang>.6?.02:closure<0 || d>1180?1:.03;
  const power=weak?'shields':tracking?'lasers':ang>1?'engines':'even';
  const intent=weak?'Brace for hits':ang>.6?'Turn to rejoin':
    closure<0?'Chase the break':tracking?'Pin target':'Line up volley';
  return {target:pick.id,throttle,power,intent};
}
