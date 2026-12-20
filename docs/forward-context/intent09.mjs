// The planner sees the set of possibilities. Only replay receives one hidden answer key.
export function settle(rows,mode) {
  if(mode==='identity' && rows.length!==1) return null;
  const common=rows[0].allowed.find(x=>rows.every(r=>r.allowed.includes(x)));
  if(common===undefined) return null;
  if(mode==='first' && rows.some(r=>r.allowed[0]!==common)) return null;
  return common;
}

export function split(rows,key) {
  return Map.groupBy(rows,r=>r.answers[key]);
}

export function tree(rows,keys,mode='safe',budget=keys.length,fixed=false) {
  const action=settle(rows,mode);
  if(action!==null) return {action,solved:rows.length,total:0,depth:0};
  const stop={action:null,solved:0,total:0,depth:0};
  if(!budget) return stop;
  let best=stop;
  for(const key of keys) {
    const groups=split(rows,key);
    if(groups.size<2) continue;
    const branches=new Map();
    let solved=0,total=rows.length,depth=0;
    for(const [answer,part] of groups) {
      const child=tree(part,keys.filter(k=>k!==key),mode,budget-1,fixed);
      branches.set(answer,child);
      solved+=child.solved;
      total+=child.total;
      depth=Math.max(depth,1+child.depth);
    }
    // Maximize coverage, minimize total questions, then break ties by depth.
    if(solved>best.solved || (solved===best.solved &&
      (total<best.total || (total===best.total && depth<best.depth))))
      best={key,branches,solved,total,depth};
    if(fixed) break;
  }
  return best;
}

export function replay(node,ask) {
  const path=[];
  while(node.branches) {
    path.push(node.key);
    node=node.branches.get(ask(node.key));
    if(!node) return {path,action:null};
  }
  return {path,action:node.action};
}
