import {resolve} from '../resolve19/resolve.mjs';
const sorted=a=>[...new Set(a)].sort();
export function board(cat,desc,goal,record=null){
 const plan=resolve(cat,desc,goal), selected=new Set(plan.bind?.profiles||[]);
 const installed=new Set(desc.value.profiles);
 const nodes=[],edges=[];
 const add=(kind,id,data={})=>nodes.push({id:kind+':'+id,kind,name:id,...data});
 const link=(from,to,role)=>edges.push({from,to,role});
 const needs=(id,list=[])=>list.forEach(p=>link('profile:'+p,id,'requires'));
 add('goal','request',{goal});
 needs('goal:request',[cat.addressProfile,...goal.profiles??[],...(goal.budget===undefined?[]:['bytes/1'])]);
 for(const id of goal.operations??[])link('operation:'+id,'goal:request','requested');
 for(const id of goal.witnesses??[])link('witness:'+id,'goal:request','requested');
 for(const id of goal.facts??[])link('fact:'+id,'goal:request','requested');
 const facts=new Set(goal.facts||[]);
 for(const [id,p] of Object.entries(cat.profiles)){
  add('profile',id,{installed:installed.has(id),selected:selected.has(id),...p});
  needs('profile:'+id,p.requires);
  for(const f of p.provides){facts.add(f);link('profile:'+id,'fact:'+f,'provides')}
 }
 for(const f of facts)add('fact',f);
 for(const [id,o] of Object.entries(cat.operations??{})){
  add('operation',id,{spec:o});needs('operation:'+id,o.requires);
  for(const f of o.inputs??[])if(facts.has(f))link('fact:'+f,'operation:'+id,'input');
 }
 for(const [id,w] of Object.entries(cat.witnesses??{})){
  add('witness',id,{spec:w});needs('witness:'+id,w.requires);
  for(const op of w.operations)link('operation:'+op,'witness:'+id,'uses');
 }
 const ids=new Set(nodes.map(n=>n.id));
 for(const id of sorted(edges.flatMap(e=>[e.from,e.to])))if(!ids.has(id)){
  const j=id.indexOf(':');add(id.slice(0,j),id.slice(j+1),{unknown:true,installed:false,selected:false});
 }
 const reach=new Set(['goal:request']);
 // Follow obligations upstream. Inputs are descriptive, never inferred as prerequisites.
 for(let n=-1;n!==reach.size;){
  n=reach.size;
  for(const e of edges)if(reach.has(e.to)&&e.role!=='input')reach.add(e.from);
 }
 for(const node of nodes)node.relevant=reach.has(node.id);
 const proof=plan.ok&&record?.verdict&&record.plan.revision===cat.revision&&
   JSON.stringify(record.description)===JSON.stringify(desc)&&
   JSON.stringify(record.plan.bind)===JSON.stringify(plan.bind)&&
   JSON.stringify(record.plan.witnesses)===JSON.stringify(plan.witnesses)&&
   JSON.stringify({core:cat.core,revision:cat.revision,...record.goal})===JSON.stringify(goal)
   ?{state:record.verdict,instance:record.instance,source:'Study 19 archived witness'}:{state:'unverified'};
 return {schema:'forward-board/1',catalogue:cat.revision,description:desc,goal,plan,proof,nodes,edges,
  uncatalogued:sorted([...installed].filter(p=>!Object.hasOwn(cat.profiles,p)))};
}
