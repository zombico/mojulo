// One definition may have many owners. Keep their IDs before the GLB writer
// gives the first placement the rig wrapper and emits empty nodes for the rest.
import {levelEntityNodes} from './scene-gltf-level.js';

export function figureParticipants(payload,level){
  const roles=new Map((level.markers??[]).filter(m=>m.kind==='entity').map(m=>[m.name,m.role]));
  const nodes=new Map(levelEntityNodes(payload).map(n=>[n.id,n]));
  const participants=[];
  const seen=new Set();
  for(const [i,entity] of (Array.isArray(payload.entities)?payload.entities:[]).entries()){
    const node=nodes.get(String(entity?.id??i));
    if(!node?.figure || entity?.body?.type!=='figure-rig')continue;
    const {id,figure,translation:at,heading,yawOffset}=node;
    if(seen.has(id))throw Error('Duplicate figure participant '+id);
    seen.add(id);
    participants.push({id,figure,at,heading,yawOffset,role:roles.get(node.name)??'thing'});
  }
  return participants;
}

export function placementTable(people,cast){
  const groups=new Map();
  const table=people.map(person=>({...person,rows:[]}));
  for(const p of table){
    if(!groups.has(p.figure))groups.set(p.figure,[]);
    groups.get(p.figure).push(p);
  }
  function proxy(first){
    return table.map((p,i)=>{
      (p.proxyRows??=[]).push(first+i);
      return {t:p.at,q:[0,0,0,1]};
    });
  }
  function place(figure,first,t,q){
    const group=groups.get(figure);
    if(!group)return [{t,q}];
    return group.map((p,i)=>{
      p.rows.push(first+i);
      // Preserve the original wrapper including explicit performance placement.
      if(!i){
        p.at=[...t];
        return {t,q};
      }
      const yaw=(p.heading+p.yawOffset)/2;
      return {t:p.at,q:[0,0,Math.sin(yaw),Math.cos(yaw)]};
    });
  }
  function report(){
    for(const p of table)if(!p.rows.length)
      p.absent=cast?.omit?.includes(p.figure)?'omitted by cast':'no packed rig';
    return {participants:table,report:table.map(({id,figure,rows,absent})=>
      ({id,figure,placed:!!rows.length,...(absent?{absent}:{})}))};
  }
  return {place,proxy,report};
}
