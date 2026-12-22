const fs=require('fs'),assert=require('node:assert/strict')
eval(['model','audit'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
const {pick,rows}=explore()
const stats={rest:rows.filter(x=>x.rest>=0).length,sparse:rows.filter(x=>x.score>=0).length,full:rows.filter(x=>x.low>=0).length,falseClear:rows.filter(x=>x.score>=0&&x.low<0).length}
console.log(stats,pick,rows.find(x=>x.offset===pick.offset&&x.follow===pick.follow))
let samples=[]
for(let b=0;b<=110;b++){
 const A=arm(-1,b,pick.offset,pick.follow),B=arm(-1,b,pick.offset,0)
 assert(Math.abs(dist(A.elbow,A.wrist)-dist(arm(-1,0).elbow,arm(-1,0).wrist))<1e-6)
 assert.deepEqual(A.artery.at(-1),A.radial[0]);assert.deepEqual(A.ulnar[0],A.fork)
 assert.deepEqual(A.flex.at(-1),A.insert);assert.deepEqual(A.flex[0],A.origin)
 assert(exact(A).gap>=0)
 samples.push({b,selected:exact(A).gap,fixed:exact(B).gap})
}
console.log(samples.find(x=>x.fixed<0),samples.at(-1))
const pieces=build(12,pick.offset,pick.follow)
console.log([...new Set(pieces.map(x=>x.name))].length)
for(let side of [-1,1]){
 const balls=pieces.filter(q=>['humerus','ulna','radius'].includes(q.name)&&Math.sign(q.p[0])===side)
 const expected=trace(arm(side,side===-1?12:8,pick.offset,pick.follow))
 assert.deepEqual(balls.map(q=>[...q.p,q.r[0]]),expected)
}
fs.writeFileSync('audit.json',JSON.stringify({pick,rows,stats,samples,names:[...new Set(pieces.map(x=>x.name))]}))
`)
