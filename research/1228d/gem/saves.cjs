const L=require('./source.json'), b=require('./books.json'), {applyClaims,playCold}=require('./rules.js'), fs=require('fs'), assert=require('node:assert/strict')
fs.mkdirSync('saves',{recursive:true})
for(const [i,[id,ed]] of Object.entries(Object.entries(b))){
 const route=require('./desk/pilot'+(+i+1)+'.json'),visit=structuredClone(require('./evidence/D0.json').release)
 applyClaims(visit.state.run,playCold(ed.book,route).claims)
 const data={base:L,recipe:{id,view:'D',cap:24,route,open:true},commands:ed.rows,events:['RH12/0'],visit}
 fs.writeFileSync('saves/'+id+'.json',JSON.stringify(data,null,2))
}
