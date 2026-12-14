// One clock for linked props, camera and sound. Each motion starts a
// specified interval after its predecessor lands, including on slow frames.
export function chain(links){
 let duration=0;
 const steps=links.map(([name,length,delay=0])=>{
  const start=duration+delay;
  duration=start+length;
  return {name,start,end:duration};
 });
 return {duration,steps,sample(time,previous=time){
  const pose={},hits=[];
  for(const {name,start,end} of steps){
   pose[name]=Math.max(0,Math.min(1,(time-start)/(end-start)));
   if(previous<end&&time>=end)hits.push(name);
  }
  return {pose,hits,done:time>=duration};
 }};
}
