// Frozen before the pilot. First 120 samples precede scoring.
export const duration=120, target=.9, intervals=[1,2,3,4,5,6,8,10,12,15,20,24,30,40,60,120];
export function weather(seed){
  let x=seed;
  const draw=()=>((x=(Math.imul(1664525,x)+1013904223)>>>0)/2**32);
  let pad=draw()<.5?'C':'I',s='';
  for(let i=0;i<240;i++){
    if(draw()<1/15)pad=pad==='C'?'I':'C';
    s+=pad;
  }
  return s;
}
export const pilot=121903;
export const holdout=Array.from({length:200},(_,i)=>820000+7919*i);
export const weatherLog=weather(pilot);
export function packet(t,size){return weatherLog.slice(120+t-size,120+t)}
