// Each round is a barrier. All requests must be selected before any reply is read.
export const modes=['linear','parallel','scatter','hierarchy','recursive','speculative','adaptive'];

function distinctHeads(queue,width,key) {
  const batch=[], used=new Set();
  for(let i=0;i<queue.length && batch.length<width;){
    const group=key(queue[i]);
    if(used.has(group)) {i++;continue;}
    used.add(group);
    batch.push(queue.splice(i,1)[0]);
  }
  return batch;
}

function children(path,order) {
  return path.length<3 ? order.filter(i=>!path.includes(i)).map(i=>[...path,i]) : [];
}

export function drive({order,choices,goal}, preview, mode, {work,rounds,actionCap=Infinity}) {
  if(!modes.includes(mode)) throw Error('Unknown scheduler');
  const queue=order.map(i=>[i]);
  let width=mode==='linear'||mode==='recursive'||mode==='adaptive'?1:3;
  // Independent counterfactuals from the root, even under a rejected prefix.
  if(mode==='speculative') for(const path of queue) queue.push(...children(path,order));
  let used=0, ticks=0, charged=0;
  while(queue.length && used<work && ticks<rounds) {
    const n=Math.min(width,work-used);
    let batch;
    if(mode==='scatter') batch=distinctHeads(queue,n,p=>p[0]);
    else if(mode==='hierarchy') batch=distinctHeads(queue,n,p=>choices[p[0]].op);
    else if(mode==='parallel'||mode==='adaptive') {
      const boundary=queue.findIndex(p=>p.length!==queue[0].length);
      batch=queue.splice(0,boundary<0?n:Math.min(n,boundary));
    } else batch=queue.splice(0,n);
    // Charge submitted primitive actions, including rejected transactions.
    // Finish an affordable prefix of the last batch. Never skip ahead for a cheaper plan.
    const cut=batch.findIndex(path=>{
      if(charged+path.length>actionCap) return true;
      charged+=path.length;
      return false;
    });
    if(cut===0) return {winner:null,stop:'actions'};
    if(cut>0) batch.length=cut;
    used+=batch.length; ticks++;
    const replies=preview(batch);
    // The common consolidator favors the shortest valid proposal, then dispatch order.
    const wins=batch.filter((p,i)=>replies[i].ok &&
      Object.entries(goal).every(([k,v])=>replies[i].sample[k]===v));
    if(wins.length) return {winner:wins.sort((a,b)=>a.length-b.length)[0],stop:'proposal'};
    if(cut>0) return {winner:null,stop:'actions'};
    batch.forEach((path,i)=>{
      if(!replies[i].ok || mode==='speculative') return;
      const next=children(path,order);
      if(mode==='recursive') queue.unshift(...next);
      else queue.push(...next);
    });
    if(mode==='adaptive') width=replies.every(r=>!r.ok)?1:Math.min(3,width+1);
  }
  return {winner:null,stop:!queue.length?'empty':used===work?'work':'rounds'};
}
