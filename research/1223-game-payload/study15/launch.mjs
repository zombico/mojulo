import fs from 'node:fs'
const read=p=>fs.readFileSync(p+'.js','utf8')
const {start,advance,runs}=Function(read('a/world')+';return {start,advance,runs}')()
let rows=[]
for(let n of 'abc'){
 let move=Function(read(n+'/motion')+';return move')()
 for(let press of [false,true]){
 let clears=[]
 for(let j=1;j<=40;j++){
 let d=j/20,s={...start(),x:-1.4,y:18-d}
 while(s.y<23&&s.status==='play'){
 let wait=s.t<30
 advance(s,0,wait?0:1,wait&&press,move,runs)
 }
 if(s.y>=23)clears.push(d)
 rows.push({n,press,d,t:s.t,outcome:s.y>=23?'across':s.status,wear:s.wear})
 }
 console.log(n,press,clears)
 }
}
fs.writeFileSync('launch.json',JSON.stringify(rows))
