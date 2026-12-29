// Transparent reduced models. The original sensor studies are separate calibration controls.
export const jobs=['laundry','leaves','grove']
const sum=x=>x.reduce((a,b)=>a+b,0)
const valid=(ok,msg)=>{if(!ok)throw Error(msg)}
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
export function cost(job,k){
  const flags=(...names)=>names.every(n=>typeof k[n]==='boolean')
  if(job==='laundry'){
    valid(flags('retain','transfer')&&Array.isArray(k.stations)&&new Set(k.stations).size===k.stations.length&&k.stations.every(e=>['W','E','S'].includes(e))&&int(k.movers,0,3)&&[40,50,60,70].includes(k.gap),'fold kit')
    return 2*k.stations.length+3*k.movers+Number(k.retain)+2*k.transfer
  }
  if(job==='leaves'){
    valid(flags('release','carry','collect','shared')&&int(k.span,1,4),'garden kit')
    return k.span+3*k.release+2*k.carry+3*k.collect-2*(k.release&&k.carry&&k.shared)
  }
  valid(flags('travel','high','diagonal')&&int(k.range,1,4)&&int(k.view,1,4),'grove kit')
  return 3*k.travel+5*k.high+k.range+k.view+2*k.diagonal
}
export function checkDesign(job,d){
  const points=cost(job,d.kit)
  valid(points<=12,'over 12 points: '+points)
  valid([d.name,d.principle,d.limit].every(s=>typeof s==='string'&&s.length>0),'describe body')
  valid(Array.isArray(d.parts)&&int(d.parts.length,8,64)&&d.parts.every(p=>Array.isArray(p)&&int(p.length,8,11)&&['box','cyl','ball'].includes(p[0])&&p.slice(1,7).every(Number.isFinite)&&p.slice(4,7).every(v=>v>0)&&['frame','shell','tool','sensor','rubber','work'].includes(p[7])&&p.slice(8).every(Number.isFinite)),'check drawing')
  return points
}
const obstacles=[[4,2],[5,2],[2,3],[3,4],[4,4],[5,5],[6,5],[2,6],[4,7],[6,8],[3,8],[5,9]]
export function blocked(x,z,high,changed){
  return high?changed&&z>=5&&z<=7:obstacles.some(p=>p[0]===x&&p[1]===z)
}
export function simulate(job,d,policy,changed=false){
  const points=checkDesign(job,d),k=d.kit,steps=[]
  const limit={laundry:35,leaves:19,grove:32}[job]
  const bound=[3,0,5,2,0,4],loose=bound.map(n=>10-n),row=bound.map(()=>0),wet=new Set()
  let item=1,done=[],depth=0,collected=0,mode='release',x=4,z=0,memory={},state={}
  const blockedHere=(a,b)=>blocked(a,b,k.high,changed)
  const finish=(pass,why)=>({pass,why,points,ticks:steps.length,state,steps})
  const snapshot=()=>job==='laundry'?{stacked:item-1,done:[...done],depth}:job==='leaves'?{bound:[...bound],loose:[...loose],row:[...row],collected,mode}:{x,z,high:k.high}
  try{
    for(let tick=1;tick<=limit;tick++){
      const ready=!changed||tick%7===0
      let obs
      if(job==='laundry')obs={item,done,ready,depth,tick}
      if(job==='leaves')obs={bound,loose,row,collected,mode,fresh:true,tick}
      if(job==='grove'){
        const cells=[]
        for(let i=0;i<=8;i++)for(let j=0;j<=10;j++)if(Math.max(Math.abs(i-x),Math.abs(j-z))<=k.range)cells.push([i,j,blockedHere(i,j)])
        const visible=x===4&&10-z<=k.view&&!Array.from({length:11-z},(_,i)=>blockedHere(x,z+i)).some(Boolean)
        obs={x,z,cells,fresh:true,tick,code:visible?'IRIS-73':null}
      }
      state=snapshot()
      const {command:c,memory:m}=policy(job,k,obs,memory)
      memory=m??{}
      steps.push({tick,before:state,c})
      if(c==='hold')return finish(false,'HOLD')
      if(c==='wait')continue
      const arr=Array.isArray(c)
      if(job==='laundry'){
        if(c==='transfer'){
          valid(done.length===3&&ready&&(k.transfer||k.movers),'handoff blocked')
          const [h,e]=({40:[284.2,26.4],50:[309.3,22.7],60:[329.3,21.1],70:[365.4,18.7]})[k.gap]
          valid(e<=24,'extension proxy over 24%')
          depth=item*h/5;item++;done=[];state=snapshot()
          valid(depth<=315,'stack too high')
          if(item===6)return finish(true,'5 packets delivered')
        }else{
          valid(arr&&int(c.length,1,2)&&new Set(c).size===c.length&&c.every(edge=>['W','E','S'].includes(edge)&&!done.includes(edge)),'bad fold')
          valid(!c.includes('S')||done.length===2,'sides first')
          valid(c.filter(e=>!k.stations.includes(e)).length+Number(!k.retain)<=k.movers,'uncontrolled crease')
          done.push(...c)
        }
      }else if(job==='leaves'){
        if(c==='switch'){
          valid(k.shared,'no shared tool')
          mode=mode==='release'?'carry':'release'
        }else{
          valid(arr&&c.length===3&&['release','carry','collect'].includes(c[0])&&k[c[0]]&&int(c[1],0,5)&&int(c[2],1,k.span)&&c[1]+c[2]<=6,'bad pass')
          valid(!k.shared||c[0]==='collect'||c[0]===mode,'wrong tool face')
          for(let i=c[1];i<c[1]+c[2];i++){
            if(c[0]==='release'){
              const freed=changed&&!wet.has(i)?bound[i]/2:bound[i]
              wet.add(i);bound[i]-=freed;loose[i]+=freed
            }else if(c[0]==='carry'){row[i]+=loose[i];loose[i]=0}
            else{collected+=row[i];row[i]=0}
          }
          valid(sum(bound)+sum(loose)+sum(row)+collected===60,'material imbalance')
          state=snapshot()
          if(collected===60)return finish(true,'60 units accounted for')
        }
      }else{
        if(arr&&c[0]==='report'){
          valid(obs.code!==null&&obs.code===c[1],'no visible matching code')
          return finish(true,'target read')
        }
        valid(k.travel&&arr&&c.length===2&&c.every(v=>int(v,-1,1))&&c.some(Boolean),'bad translation')
        const [u,v]=c
        valid(int(x+u,0,8)&&int(z+v,0,10),'left grid')
        valid(!u||!v||k.diagonal&&!blockedHere(x+u,z)&&!blockedHere(x,z+v),'corner blocked')
        valid(!blockedHere(x+u,z+v),'contact')
        x+=u;z+=v
      }
      state=snapshot()
    }
    return finish(false,'time limit')
  }catch(e){return finish(false,e.message)}
}
