// Deliberately dimensionless teaching constants. One opening reference rate
// transfers one model unit per model time. No patient calibration.
import {oxygen} from './exchange.mjs';
export const dt=.25,frames=40;
const dissolved=p=>.08*p;
const bound=p=>8*p*p/(36+p*p);
const content=p=>dissolved(p)+bound(p);
const tissueSlope=.2;
function pressure(amount){
 let lo=0,hi=amount/.08;
 for(let i=0;i<48;i++){
  const p=(lo+hi)/2;
  if(content(p)<amount)lo=p;else hi=p;
 }
 return (lo+hi)/2;
}
export function transport({air=12,area=1,thickness=1,flow=.5,demand=.6}={}){
 for(const [v,min,max] of [[air,0,18],[area,.25,2],[thickness,.5,3],[flow,0,1],[demand,0,1.5]])
  if(!Number.isFinite(v)||v<min||v>max)throw RangeError('Transport setting outside the lesson range');
 const exchange=blood=>oxygen({air,area,thickness,blood}).rate;
 let blood=content(6),tissue=3*tissueSlope,used=0,net=0,delivered=0;
 const initial=blood+tissue;
 const rows=[];
 for(let i=0;i<=frames;i++){
  const p=i===0?6:pressure(blood);
  const rate=exchange(p);
  const error=initial+net-blood-tissue-used;
  if(Math.abs(error)>1e-9||blood<0||tissue<0)throw Error('Oxygen accounting failed');
  rows.push({step:i,time:i*dt,initial,net,blood,p,bound:bound(p),dissolved:dissolved(p),
   tissue,used,delivered,unmet:Math.max(0,demand*i*dt-used),error,rate});
  if(i===frames)break;
  // Clamp a step at equilibrium with the air reservoir, including reverse exchange.
  const change=Math.sign(rate)*Math.min(Math.abs(rate)*dt,Math.abs(content(air)-blood));
  blood+=change;net+=change;
  // Flow sets how much blood is available. Only excess over tissue pressure
  // can unload. Stop at equal pressure or the flow limit, whichever comes first.
  const available=flow*dt*Math.max(0,blood-content(tissue/tissueSlope));
  let lo=0,hi=available;
  for(let k=0;k<40;k++){
   const amount=(lo+hi)/2;
   if(content((tissue+amount)/tissueSlope)<blood-amount)lo=amount;else hi=amount;
  }
  blood-=lo;tissue+=lo;delivered+=lo;
  const uptake=Math.min(tissue,demand*dt);
  tissue-=uptake;used+=uptake;
 }
 return rows;
}
