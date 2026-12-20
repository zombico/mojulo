// Non-preemptive discrete-event scheduler. A job publishes its result on completion.
// Resource reservations last for [start,end). Skipped jobs take no resources.
export function schedule(tasks,{workers=3,memory=5,policy='critical'}={}){
 const positive=n=>Number.isSafeInteger(n)&&n>0;
 if(!positive(workers)||!positive(memory)||!['critical','fifo'].includes(policy))throw Error('invalid limits');
 const map=new Map(),children=new Map(),priority=new Map(),path=new Set();
 for(const t of tasks){
  if(!t.id||map.has(t.id)||!positive(t.cost)||!positive(t.space)||!Array.isArray(t.after))throw Error('invalid job');
  map.set(t.id,t);children.set(t.id,[]);
 }
 for(const t of tasks)for(const x of t.after){
  if(!map.has(x))throw Error('missing predecessor '+x);
  children.get(x).push(t.id);
 }
 function length(id){
  if(path.has(id))throw Error('unbounded cycle');
  if(priority.has(id))return priority.get(id);
  path.add(id);
  const n=map.get(id).cost+Math.max(0,...children.get(id).map(length));
  path.delete(id);priority.set(id,n);return n;
 }
 for(const id of map.keys())length(id);
 const pending=new Set(tasks),out=new Map(),live=[],log=[];
 let time=0,peak=0,space=0,busy=0;
 const inputs=t=>Object.fromEntries(t.after.map(x=>[x,out.get(x)]));
 while(pending.size||live.length){
  for(const e of live.filter(e=>e.end===time)){
   const t=map.get(e.id);
   out.set(e.id,t.run(inputs(t)));space-=t.space;live.splice(live.indexOf(e),1);
  }
  let changed=true;
  while(changed){
   changed=false;
   for(const t of pending)if(t.after.every(x=>out.has(x))&&t.when&&!t.when(inputs(t))){
    out.set(t.id,null);pending.delete(t);changed=true;
    log.push({id:t.id,skipped:true,at:time});
   }
  }
  const ready=[...pending].filter(t=>t.after.every(x=>out.has(x)));
  if(policy==='critical')ready.sort((a,b)=>priority.get(b.id)-priority.get(a.id));
  for(const t of ready){
   if(live.length>=workers)break;
   if(space+t.space>memory||t.lock&&live.some(e=>e.lock===t.lock))continue;
   let lane=0;while(live.some(e=>e.lane===lane))lane++;
   const e={id:t.id,after:t.after,lane,space:t.space,start:time,end:time+t.cost,lock:t.lock||null};
   live.push(e);log.push(e);pending.delete(t);space+=t.space;busy+=t.cost;peak=Math.max(peak,space);
  }
  if(live.length)time=Math.min(...live.map(e=>e.end));
  else if(pending.size)throw Error('insufficient workspace: '+ready.map(t=>t.id).join(','));
 }
 return {time,peak,busy,log,output:Object.fromEntries(out)};
}
