import fs from 'node:fs'
const read=n=>fs.readFileSync('shop/'+n+'.js','utf8')
let d=read('driver')
const {runs,advance,start,move,demo,geometry}=Function(read('world')+read('motion')+d+d.replace('function demo','function geometry').replace('if(flow){','if(row[3]<2){')+';return {runs,advance,start,move,demo,geometry}')()
let stats=[]
for(let sign of [1,-1])for(let b of [false,true]){
 let course=runs.map(([x,a,z,w,c])=>[x*sign,a,z,w,c*sign])
 let rows=[]
 for(let j=0;j<100;j++){
 let phase=j/100,s={...start(),phase,support:Math.floor(2*phase),x:course[5][0],y:18}
 while(s.y<23&&s.status==='play')advance(s,0,1,b,move,course)
 rows.push({phase,clear:s.y>=23,offset:Math.abs(s.x-course[5][0]),t:s.t})
 }
 console.log(sign,b,rows.filter(x=>x.clear).length,rows[0],rows[50])
 stats.push({sign,b,rows})
}
fs.writeFileSync('foot.json',JSON.stringify(stats))
