import fs from 'node:fs'
const read=p=>fs.readFileSync(p+'.js','utf8')
const {start,advance,runs}=Function(read('a/world')+';return {start,advance,runs}')()
let results=[]
for(let [i,n] of ['a','b','c'].entries()){
 let source=read(n+'/motion'),plain=source.replace(['+12*s.coil','+13*s.push','+18*spring'][i],'+0')
 if(source===plain)throw Error('missing coefficient')
 let d=read(n+'/driver'),width=d.replace(/(row|r)\[4\]&&/g,'$1[3]<2&&').replace('row=>row[4])','row=>row[3]<2)')
 function test(mode,board,m=source,driver=d){
 let {move,demo}=Function(m+'\n'+driver+'\nreturn {move,demo}')(),s=start()
 let by={solid:0,panel:0},held={solid:0,panel:0}
 while(s.status==='play'){
 let [x,y,b]=demo(s,board)
 let type=board.find(q=>s.y>=q[1]&&s.y<q[2])[3]<2?'panel':'solid'
 by[type]++;held[type]+=+b
 advance(s,x,y,b,move,board)
 }
 const r={n,mode,t:s.t,status:s.status,y:s.y,by,held,wear:s.wear}
 console.log(n,mode,r.status,r.t,r.y.toFixed(2),mode==='standard'?[by,held,r.wear]:'')
 results.push(r)
 }
 test('standard',runs)
 test('no boost',runs,plain)
 test('width',runs.map(q=>[...q.slice(0,4),0]),source,width)
 test('long fuse',runs.map(q=>[...q.slice(0,4),q[4]?999:0]))
}
fs.writeFileSync('extra.json',JSON.stringify(results,null,2))
