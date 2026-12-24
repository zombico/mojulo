import fs from 'node:fs'
const results=[]
for(const n of 'abc'){
const {world,step}=Function(fs.readFileSync(n+'/world.js','utf8')+';return {world,step}')()
function wins(w){
 let a=[]
 function rec(s,path){
 if(s.result==='win'){a.push(path);return}
 if(path.length>=10||s.result!=='play')return
 for(let j=0;j<w.actions.length;j++){
 let next=step(w,s,j)
 if(n==='a'&&next.i===s.i)continue
 rec(next,path+j)
 }}
 rec(w.start,'')
 return a.sort((x,y)=>x.length-y.length||x.localeCompare(y))
}
let base=wins(world(0)),rows=[],prev
for(let y=0;y<=30;y++){
 let w=world(y),a=wins(w)
 let gained=a.filter(x=>!base.includes(x)),lost=base.filter(x=>!a.includes(x))
 let row={year:y,count:a.length,first:a[0].split('').map(Number),gained,lost}
 if(prev!==a.join(','))console.log(n,y,a.length,a[0],gained.length,lost.length,gained[0],lost[0])
 prev=a.join(',')
 rows.push(row)
}
let w=world(),a=wins(w),rem=[]
for(let key of ['grips','loose'])if(w.start[key]){
 for(let x of w.start[key]){
 let v=world();v.start[key]=v.start[key].filter(z=>z!==x)
 let b=wins(v)
 let q={x,gained:b.filter(p=>!a.includes(p)),lost:a.filter(p=>!b.includes(p))}
 console.log('omit',x,q.gained.length,q.lost.length,q.lost[0]);rem.push(q)
 }}
results.push({rows,base,a,rem})
}
fs.writeFileSync('exact.json',JSON.stringify(results))
