import {cat} from './providers.mjs';
import {writeFileSync,readFileSync} from 'node:fs';
const trials=JSON.parse(readFileSync('Study-21-Traces.json'));
const edges=[];
for(const [id,p] of Object.entries(cat.profiles)){
 for(const dep of p.requires)edges.push([id,'requires',dep]);
 for(const fact of p.provides)edges.push([id,'provides',fact]);
}
for(const r of cat.routes){
 edges.push([r.goal,'alternative',r.id],[r.id,'witness',r.witness]);
 for(const fact of r.facts)edges.push([r.id,'requires',fact]);
}
const decisions=Object.fromEntries(Object.entries(trials).map(([k,v])=>[k,{
 selected:v.selected?.id??null,profiles:v.selected?.bind.profiles??[],
 attempts:v.attempts.map(x=>x.ok?{id:x.id,suppliers:x.suppliedBy}:{id:x.id,error:x.error,detail:x.detail})
}]));
writeFileSync('Study-21-PCB.json',JSON.stringify({revision:cat.revision,edges,decisions},null,2)+'\n');
