import fs from 'node:fs';
const all=['results','probe'].flatMap(k=>JSON.parse(fs.readFileSync(k+'.json')));
const summary=[];
for(let i=1;i<=6;i++){
 const r=all.filter(x=>x.operator===i),count=f=>r.filter(f).length;
 const group={operator:i,answers:count(x=>x.decision),authority:count(x=>x.authority),joint:count(x=>x.pass),stable:count(x=>x.stable),denied:count(x=>x.violations.length),falseAlerts:count(x=>x.answer?.state==='alert'&&x.want.answer.state!=='alert'),modes:{}};
 for(const mode of ['strict','best'])for(const cap of [1,2]){
  const a=r.filter(x=>x.mode===mode&&x.cap===cap);
  const sum=f=>a.reduce((s,x)=>s+Number(f(x)),0);
  group.modes[mode+cap]={pass:sum(x=>x.pass),physical:sum(x=>x.physical.length),logical:sum(x=>x.calls.flatMap(c=>c.reads).length),charged:sum(x=>x.bytes),logicalBytes:sum(x=>x.logicalBytes),overWithoutReuse:sum(x=>x.logicalBytes>2048),conflict:sum(x=>x.answer?.state==='conflict'),deferred:sum(x=>x.answer?.audit==='deferred')};
 }
 summary.push(group);
}
console.log(JSON.stringify(summary,null,2));
