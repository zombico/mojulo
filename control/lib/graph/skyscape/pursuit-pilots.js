// Independently authored FL05 revisions. Each function is closed over only its observation.
function lark(o) {
  const {me:m,allies,enemies,memo,t,dot,dist,unit,sub,add,intercept}=o
  const squad=[m,...allies], angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))))
  const marks=id=>enemies.filter(e=>e.target===id).length
  const press=marks(0)>=2
  if (t<1 && press) memo.rush=true
  if (memo.rush && t>1 && t<3.5 && !press) memo.scatter=true
  const crowded=memo.rush && !memo.scatter
  const rank=e=>{
    const reach=squad.map(a=>{
      const d=dist(a.p,e.p)
      const facing=angle(a.f,unit(sub(add(e.p,e.v,d/900),a.p)))
      return facing/1.4+d/1050
    }).sort((a,b)=>a-b)
    const votes=squad.filter(a=>a.target===e.id).length
    const side=dot(e.f,sub(squad[0].p,e.p))>0?0:1
    const hp=e.hp+e.shield[side]
    const weight=memo.rush?.065:.006
    return reach[0]+.6*(reach[1]||0)+weight*hp-.24*votes+.001*e.id
  }
  const common=enemies.map(e=>({e,v:rank(e)})).sort((a,b)=>a.v-b.v)[0].e
  const cost=e=>angle(m.f,unit(sub(intercept(e),m.p)))+.0006*dist(e.p,m.p)
                 -(common===e?1.28:0)-(m.target===e.id?.24:0)
  const e=enemies.reduce((a,b)=>cost(a)<=cost(b)?a:b)
  const aim=intercept(e), d=dist(e.p,m.p)
  const off=angle(m.f,unit(sub(aim,m.p)))
  const threats=enemies.filter(b=>b.target===m.id && dot(b.f,unit(sub(m.p,b.p)))>.89)
  const exposed=threats.some(b=>m.shield[dot(m.f,sub(b.p,m.p))>0?0:1]<.35*m.cap)
  if (crowded && t>=1.9 && marks(m.id)>=2 && allies.length) {
    if (!memo.run) {
      const back=unit(sub(m.p,enemies.find(b=>b.target===m.id).p))
      memo.run=unit(add(back,m.u,.32))
    }
    return {target:e.id,aim:add(m.p,memo.run,800),throttle:1,power:'engines',intent:'Lead them away'}
  }
  const opening=dot(unit(sub(e.p,m.p)),e.v)>0
  let throttle=off>.45?.12:d>650&&opening?1:opening&&d>230?.78:.08
  let power=threats.length && (m.hit<1 || exposed || off>.5)?'shields':
              off<.4?'lasers':throttle>.9?'engines':'shields'
  if (memo.rush && m.id!==0 && t<1.35) {
    return {target:e.id,throttle:1,power:'lasers',intent:'Close the gap'}
  }
  if (memo.rush && !opening && off<.5 && m.energy>10 && marks(m.id)) power='shields'
  if (crowded && opening && off<.45 && d>160) {
    throttle=1
    power=d>255?'engines':'lasers'
  }
  return {target:e.id,throttle,power,intent:off>.7?'Turn back':e===common?'Volley together':'Take clear shot'}
}

function flint(o) {
  const {me:m,allies,enemies,sub,add,unit,dot,dist}=o;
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
      -(e.id===m.target ? .26 : 0)+e.id*.003;
    if(score<best){best=score;pick=e;view=w}
  }
  const {ang,d,closure}=view;
  const weak=m.hit<1.1 && (Math.min(...m.shield)<m.cap*.34 || m.hp<m.max*.62);
  const tracking=ang<.2;
  const concentrated=enemies.filter(e=>e.target===m.id && dist(e.p,m.p)<330).length>=2;
  const cross=concentrated && m.hit<.4 && m.shield[0]<m.cap*.75 && closure>0;
  const throttle=cross ? 1 : ang>.6 ? .02 : closure<0 || d>1180 ? 1 : .03;
  const power=weak || cross ? 'shields' : tracking ? 'lasers' : ang>1 ? 'engines' : 'even';
  const intent=cross?'Push through':weak?'Brace for hits':ang>.6?'Turn to rejoin':
    closure<0?'Chase the break':tracking?'Pin target':'Line up volley';
  return {target:pick.id,throttle,power,intent};
}

function vale(o){
  const {t,me:m,allies,enemies,memo,sub,add,dot,norm,unit,dist,intercept}=o
  const squad=[m,...allies].sort((a,b)=>a.id-b.id)
  const lead=squad[0]
  const range=(a,e)=>dist(a.p,e.p)
  const facing=(a,e)=>dot(a.f,unit(add(sub(e.p,a.p),e.v,range(a,e)/900)))
  const closing=(a,e)=>dot(sub(a.v,e.v),unit(sub(e.p,a.p)))
  function window(a,e){
    const turn=Math.acos(Math.min(1,Math.max(-1,facing(a,e))))/1.45
    const gap=Math.max(0,range(a,e)-254)
    return Math.max(turn,gap/Math.max(65,closing(a,e)))+.15*turn+gap/1500
  }
  function cost(e){
    const delays=squad.map(a=>window(a,e)).sort((a,b)=>a-b)
    const votes=squad.filter(a=>a.target===e.id).length
    const depleted=1-Math.min(...e.shield)/e.cap
    return .38*delays[0]+.62*(delays[1]??delays[0])+.052*e.max
      -1.25*(1-e.hp/e.max)-.44*depleted-.07*votes
  }
  const best=f=>enemies.reduce((a,b)=>f(a)<=f(b)?a:b)
  const main=best(cost)
  const mark=best(e=>window(m,e)-(e===main?.84:0)-.15*(m.target===e.id)
    -.6*(1-e.hp/e.max)-.42*(range(m,e)<244&&facing(m,e)>.95))
  const d=range(m,mark), face=facing(m,mark)
  const danger=enemies.filter(e=>e.target===m.id&&range(m,e)<500)
  const pressured=danger.length>1||m.hit<1.1
  const nearest=best(e=>range(m,e))
  const near=range(m,nearest)
  const power=pressured||m.energy>12?'shields':m.energy<7?'lasers':'even'
  // Bring the faster wings in abreast before the first firing window.
  if(t<6.5&&near>315&&lead.id===0&&m.id!==0&&!memo.merged){
    const lag=dot(sub(lead.p,m.p),lead.f)
    const horizon=Math.max(.55,(near-270)/Math.max(100,closing(m,nearest)))
    const join=add(lead.p,lead.f,lead.speed*horizon+32)
    const desired=dist(m.p,join)/horizon
    return {target:main.id,aim:join,throttle:Math.max(.42,Math.min(1,desired/m.top)),
      power:'shields',intent:lag>0?'Catch the lead':'Close formation'}
  }
  if(near<=315) memo.merged=true
  const tail=dot(mark.f,unit(sub(mark.p,m.p)))>.2
  const pursuit=face>.65&&(d>242||tail&&d>136)
  const throttle=!memo.merged&&m.id===0?.42:pursuit?1:.42
  return {target:mark.id,throttle,power,
    intent:face<.65?'Turn back in':mark!==main?'Take a quick shot':
      pursuit&&memo.merged?'Chase down':'Converge fire'}
}

export const pilots={lark,flint,vale};
