import fs from 'node:fs'
const read=p=>fs.readFileSync(p+'.js','utf8')
const {start,advance}=Function(read('a/world')+';return {start,advance}')()
let out=[]
for(let n of 'abc'){
 let move=Function(read(n+'/motion')+';return move')()
 let dry=[[0,-100,100,100,0]]
 function run(hold,release){
 let s=start()
 for(let t=0;t<30;t++)advance(s,0,0,hold,move,dry)
 for(let t=0;t<27;t++)advance(s,1,0,!release,move,dry)
 return {right:s.x,forward:s.y-1,face:s.a*180/Math.PI}
 }
 out.push({n,held:run(true,false),charged:run(true,true),free:run(false,true)})
}
console.log(out)
fs.writeFileSync('boots.json',JSON.stringify(out,null,2))
