// A finite action grammar and observable goals replace language understanding.
// No evaluator labels, hidden terrain, raw graph or simulator handles enter this function.
export function plan({text,goal}, ask, depth, limit=3) {
  const roots=depth<0 ? [] : ask({op:'locate',text})?.matches;
  if (depth>=0 && !roots?.length) return null;
  const queue=roots.map(r=>[r.id,0]), seen=new Set(), choices=depth<0 ? (ask({op:'catalog'})?.choices??[]) : [];
  for (const [id,d] of queue) {
    if (seen.has(id)) continue;
    seen.add(id);
    const info=ask({op:'inspect',id});
    if (!info) return null;
    choices.push(...info.choices);
    if (d<depth) {
      for (const [from,,to] of info.edges) if (to===id) queue.push([from,d+1]);
    }
  }
  const candidates=[[]];
  for (const prefix of candidates) {
    for (const choice of choices) {
      if (prefix.includes(choice)) continue;
      const actions=[...prefix,choice];
      const reply=ask({op:'preview',actions});
      if (!reply) return null;
      if (!reply.ok) continue;
      if (Object.entries(goal).every(([key,value])=>reply.sample[key]===value)) return actions;
      if (actions.length<limit) candidates.push(actions);
    }
  }
  return null;
}
