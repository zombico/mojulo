import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync(f,'utf8')
const corpus=[],summary=[]
for(let i=0;i<3;i++){
 let rows=[]
 for(let level=0;level<3;level++){
 const d='abc'[(level+3-i)%3]
 const site=JSON.parse(read(d+'/sites.json'))[i],feature=['mud','loose','grips'][i]
 const {game,step,view}=Function(read(d+'/game.js')+'\nreturn {game,step,view}')()
 function solve(z){
 let g=game(z),wins=[],losses=0,unfinished=0
 const go=(s,p)=>{
 if(s.result==='win'){wins.push(p);return}
 if(s.result==='loss'){losses++;return}
 if(p.length===8){unfinished++;return}
 for(let j=0;j<g.actions.length;j++){
 let a=step(z,s,j)
 assert(['play','win','loss'].includes(a.result))
 go(a,p+j)
 }}
 go(g.start,'')
 wins.sort((a,b)=>a.length-b.length||a.localeCompare(b))
 return {wins,losses,unfinished}
 }
 const base=solve(site)
 const set=new Set(base.wins)
 function diff(z){
 let r=solve(z),next=new Set(r.wins),lost=base.wins.filter(x=>!next.has(x)),gained=r.wins.filter(x=>!set.has(x))
 return {n:r.wins.length,lost:lost.length,gained:gained.length,example:[...lost,...gained].sort((a,b)=>a.length-b.length)[0]||null}
 }
 const empty=level?diff({...site,[feature]:[]}):null
 const shifted=level?diff({...site,[feature]:site[feature].map(k=>(k+1)%site.spots.length)}):null
 const prose=diff({...site,story:''})
 const g=game(site)
 for(let tape of [base.wins[0]||'',empty?.example||'',shifted?.example||'']){
 let s=g.start
 for(let b of tape){
 if(s.result!=='play')break
 let before=JSON.stringify(s),a=step(site,s,+b)
 assert.equal(before,JSON.stringify(s));assert.deepEqual(a,step(site,s,+b));assert(view(site,s).markers);s=a
 }}
 const subsets=[];if(level)for(let mask=0;mask<2**site[feature].length;mask++){let keep=site[feature].filter((x,j)=>mask&(1<<j));subsets.push({keep,...diff({...site,[feature]:keep})})}
 let row={i,d,level,title:g.title,n:set.size,losses:base.losses,unfinished:base.unfinished,solution:base.wins[0],empty,shifted,prose,subsets}
 console.log(g.title,set.size,base.unfinished,base.wins[0],empty,shifted,subsets.filter(z=>z.n).length)
 rows.push(row);corpus.push({i,d,level,wins:base.wins})
 }
 summary.push(rows)
}
fs.writeFileSync('outcomes.json',JSON.stringify(corpus))
fs.writeFileSync('results.json',JSON.stringify(summary))
