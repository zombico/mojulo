import fs from 'node:fs'
const read=p=>fs.readFileSync(p+'.js','utf8')
const {runs,advance,start,floorAt}=Function(read('a/world')+'\nreturn {runs,advance,start,floorAt}')()
const out=[]
for(let [i,n] of ['a','b','c'].entries()){
 const d=read(n+'/driver')
 const edited=d.replace('if(flow){','if(rowWidth<2){'.replace('rowWidth','course[row][3]')).replace('if(row[4]){','if(row[3]<2){').replace('if(!r[4]){','if(r[3]>=2){')
 if(d===edited)throw Error(n)
 const {move,demo}=Function(read(n+'/motion')+'\n'+edited+'\nreturn {move,demo}')()
 for(let sign of [1,-1]){
 let course=runs.map(([x,l,r,w])=>[x*sign,l,r,w,0])
 let s=start()
 while(s.status==='play')advance(s,...demo(s,course),move,course)
 console.log(n,sign,s.status,s.t,s.y)
 out.push({n,sign,status:s.status,t:s.t,y:s.y})
 }
}
fs.writeFileSync('width.json',JSON.stringify(out))
