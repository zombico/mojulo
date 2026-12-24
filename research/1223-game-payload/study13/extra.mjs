import fs from 'node:fs'
const read=n=>fs.readFileSync('shop/'+n+'.js','utf8')
let d=read('driver')
const {runs,advance,start,move,demo,geometry}=Function(read('world')+read('motion')+d+d.replace('function demo','function geometry').replace('if(flow){','if(row[3]<2){')+';return {runs,advance,start,move,demo,geometry}')()
let data=[]
for(let i of [1,3,5])for(let b of [false,true]){
 let [x,y,end,w]=runs[i],s={...start(),x,y},cross={}
 while(s.y<end&&s.status==='play')advance(s,0,1,b,move)
 cross={i,b,t:s.t,offset:s.x-x,y:s.y,clear:s.y>=end,margin:w-Math.abs(s.x-x)}
 data.push(cross);console.log(cross)
}
let course=runs.map(r=>[...r.slice(0,4),0])
for(let f of [demo,geometry]){
 let s=start()
 while(s.status==='play')advance(s,...f(s,course),move,course)
 console.log(f.name,s.status,s.t)
 data.push({driver:f.name,status:s.status,t:s.t})
}
fs.writeFileSync('extra.json',JSON.stringify(data,null,2))
