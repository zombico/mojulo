// Runtime, shared verbatim by offline export and replay. Only selected
// instructions run. The bindings and targets are authored game design.
export function start(){
  return {tick:0,progress:0,heat:0,index:0,status:'open',active:false,signal:false}
}
export function turn(plan,old,action){
  if(old.status!=='open')return old
  const {code,nodes,goal,gas}=plan
  const s={...old},read={}
  for(const {key,reads} of code){
    const [a,b,c,d]=reads.map(k=>read[k])
    switch(key){
      case 'act':read.act=!!action;break
      case 'beat':read.beat=s.tick=old.tick+1;break
      case 'lit':read.lit=(a-1)%6<3;break
      case 'stride':read.stride=a;break
      case 'exposed':read.exposed=a&&b;break
      case 'passage':read.passage=old.progress+Number(a);break
      case 'chamber':read.chamber=s.heat=a?old.heat+1:Math.max(0,old.heat-2);break
      case 'torch':read.torch=a>old.heat;break
      case 'firing':read.firing=a;break
      case 'glaze':read.glaze=old.progress+Number(a);break
      case 'progress':read.progress=s.progress=a;break
      case 'signal':read.signal=s.signal=a;break
      case 'episodes':s.index=nodes[old.index].to[Number(a)];read.episodes=nodes[s.index];break
      case 'rupture':read.rupture=a.broken;break
      case 'overheat':read.overheat=a>6;break
      case 'hazard':read.hazard=!!a;break
      case 'result':
        s.status=b?'broken':d?'overheat':a>=goal?'won':c>=gas?'timeout':'open'
        break
      case 'crossing':case 'glass':s.active=a>old.progress;s.shown=b;break
      case 'warning':s.warning=a;break
      default:throw Error('Unbound '+key)
    }
  }
  return s
}
