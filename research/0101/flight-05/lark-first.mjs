export default function lark(o) {
  const {me:m, allies, enemies, memo, t, dot, dist, unit, add, sub, intercept}=o
  const angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))))
  const squad=[m,...allies]
  const value=e=>{
    const reach=squad.map(a=>{
      const d=dist(a.p,e.p)
      const facing=angle(a.f,unit(sub(add(e.p,e.v,d/900),a.p)))
      return facing/1.4+d/1050
    }).sort((a,b)=>a-b)
    const votes=squad.filter(a=>a.target===e.id).length
    return reach[0]+.6*(reach[1]||0)+.006*(e.hp+Math.min(...e.shield))-.24*votes+.001*e.id
  }
  const ranked=enemies.map(e=>({e,v:value(e)})).sort((a,b)=>a.v-b.v)
  const common=ranked[0].e
  const cost=e=>angle(m.f,unit(sub(intercept(e),m.p)))+.0006*dist(e.p,m.p)
                 -(common===e?1.28:0)-(m.target===e.id?.24:0)
  const e=enemies.reduce((a,b)=>cost(a)<=cost(b)?a:b)
  const aim=intercept(e), d=dist(e.p,m.p)
  const off=angle(m.f,unit(sub(aim,m.p)))
  const threats=enemies.filter(b=>b.target===m.id && dot(b.f,unit(sub(m.p,b.p)))>.89)
  const exposed=threats.some(b=>m.shield[dot(m.f,sub(b.p,m.p))>0?0:1]<.35*m.cap)
  const danger=threats.length>=2 || threats.length && (exposed || m.hp<.62*m.max)
  if (danger && allies.length && d>350 && off<.85 && t>.4) {
    if(!memo.dodge || memo.dodge<t) memo.dodge=t+1.35
  }
  if(memo.dodge>t && d>200 && off<1.2){
    const s=memo.dodge-t
    const bias=s>.89?.65:s>.3?-.65:0
    return {target:e.id,aim:add(aim,[0,1,0],bias*d),throttle:1,power:'shields',intent:'Draw their fire'}
  }
  const opening=dot(unit(sub(e.p,m.p)),e.v)>0
  const throttle=off>.45?.12:d>650&&opening?1:opening&&d>230?.78:.08
  const power=threats.length && (m.hit<1 || exposed || off>.5)?'shields':
              off<.4?'lasers':throttle>.9?'engines':'shields'
  return {target:e.id,throttle,power,intent:off>.7?'Turn back':e===common?'Volley together':'Take clear shot'}
}
