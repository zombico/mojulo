const fs=require('fs'),d=require('./results.json'),diag=require('./diagnostic.json')
const {steps,rows,ever,present}=d
const sum=(r,k)=>r.reduce((n,t)=>n+t[k],0),range=(r,k)=>[Math.min(...r.map(x=>x[k])),Math.max(...r.map(x=>x[k]))]
const table=[0,1,2,3].map(id=>{let a=rows.filter(t=>t.id===id);return {id,n:a.length,opened:range(a,'opened'),seen:range(a,'seen'),peak:range(a,'gas')[1],avg:sum(a,'opened')/a.length}})
const stats={table,ever,present,errors:sum(rows,'changed'),n:rows.length,step:range(steps,'opened'),seen:range(steps,'seen'),allsum:sum(steps,'opened'),seensum:sum(steps,'seen'),individual:sum(rows,'opened'),ref:sum(rows,'refHouses'),refOver:rows.filter(r=>r.refGas>d.limit).length,mirrorLost:diag.filter(t=>t.missing).length,missing:sum(diag,'missing'),oracle:sum(diag,'changed')}
console.log(stats)
if(rows.length!==126)process.exit(1)
for(let [name,data] of Object.entries({views:rows,moments:steps.map(({active,...r})=>r),replay:diag})){
 let keys=Object.keys(data[0])
 fs.writeFileSync(name+'.csv',[keys.join(','),...data.map(r=>keys.map(k=>r[k]).join(','))].join('\n'))
}
fs.writeFileSync('summary.json',JSON.stringify(stats,null,2))
const read=f=>fs.readFileSync(f,'utf8')
fs.writeFileSync('Right-to-Remain-Dormant-05.html',read('page.html')+read('world.js')+'\nconst summary='+JSON.stringify(stats)+';\n'+read('ui.js')+'\n</script></html>')
