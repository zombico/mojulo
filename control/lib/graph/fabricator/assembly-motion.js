export function assembly(nodes) {
  if(!nodes.length)throw Error('Empty assembly');
  const ids=new Set();
  for(const n of nodes){
    if(!n.id||ids.has(n.id)||(ids.size ? !ids.has(n.parent) : n.parent!=null))
      throw Error('Assembly needs unique IDs and a parent before each child');
    if(!['fixed','linear','rotary'].includes(n.joint))throw Error('Unknown joint');
    if(n.joint!=='fixed'&&(!['x','y','z'].includes(n.axis)||!n.input||!Number.isFinite(n.scale)))
      throw Error('Missing motion binding');
    ids.add(n.id);
  }
  return nodes;
}

export function jointPositions(nodes,channels){
  return Object.fromEntries(nodes.filter(n=>n.joint!=='fixed').map(n=>{
    const q=channels[n.input]*n.scale+(n.offset??0);
    if(!Number.isFinite(q))throw Error('Missing or invalid '+n.input);
    return [n.id,q];
  }));
}

export function pose(drive,{x,z,left,right,shoulder,elbow,wrist}){
  const mean=(left+right)/2;
  return jointPositions(drive.nodes,{x,z,shoulder,elbow,wrist,rack:drive.travel/2-mean,
    leftError:left-mean,rightError:right-mean});
}
