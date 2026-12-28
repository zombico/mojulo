const fs=require('node:fs'),{install,playCold}=require('./rules.js')
const arms={relay:['relay1','relay2','relay3','relay4'],pair:['pair1','pair2'],solo:['solo'],pool:require('./order.json').pool}
function branches(book){
 const paths=[[]]
 for(let path of paths){
  const s=playCold(book,path)
  for(const a of book.acts)if(a.from===s.token&&playCold(book,path.concat(a.to)))paths.push(path.concat(a.to))
 }
 return paths
}
const summary={},all={}
for(const [ix,[id,entries]] of Object.entries(Object.entries(arms))){
 const cap=24/entries.length
 const rows=[],origin=[],failed=[]
 for(const name of entries){
  const incoming=JSON.parse(fs.readFileSync('desk/'+name+'.json')).slice(0,cap)
  const bad=install(incoming,cap).reject
  for(const [i,row] of incoming.entries()){
   if(id==='pool'&&bad.includes(i)){failed.push([name,i]);rows.push(['invalid']);origin.push(name);continue}
   rows.push(row);origin.push(name)
  }
 }
 const book=install(rows)
 const paths=branches(book)
 const stages=[4,6,8,12,18,24].map(limit=>{
  const subset=install(rows.slice(0,limit))
  const list=branches(subset).slice(1).map(route=>playCold(subset,route))
  return {limit,actions:list.length,effects:[...new Set(list.filter(r=>r.claims.length).map(r=>r.claims.sort().join('+')))],parts:subset.parts.length}
 })
 const soloBook=install(rows.slice(6))
 const drop=book.acts.filter(a=>a.i>=6&&!soloBook.acts.some(x=>x.to===a.to)).map(a=>a.to)
 const edition={id,entries,cap,rows,origin,paths,stages,drop,book}
 all[id]=edition
 fs.writeFileSync('ledgers/'+id+'.json',JSON.stringify(edition,null,1))
 fs.writeFileSync('desk/pilot'+(Number(ix)+1)+'.txt',JSON.stringify({actions:book.acts,parts:book.parts,notes:book.notes}))
 console.log(id,rows.length,'rejections',book.reject,'actions',paths.length-1,'parts',book.parts.length,stages.at(-1).effects,'lost',drop)
}
fs.writeFileSync('books.json',JSON.stringify(all))
