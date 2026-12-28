const ports=[0,1,2,3,4,5,6,7],cases=['Rest','Repaint','Service','Pawl','Exchange','Overhaul','Rotate','Aftershock']
const parity=x=>((0x6996>>x)&1)
function sample(a,m){return a.reduce((v,n,i)=>v|(parity(n&m)<<i),0)}
const copy=g=>g.map(a=>a.slice())
function begin(layout){return [2,4,9].map(m=>[m,sample(layout,m),0])}
function scene(h,step,layout){
 const map=layout.slice()
 if(h===4){const i=map.indexOf(0),j=map.indexOf(2);[map[i],map[j]]=[map[j],map[i]]}
 if(h===6||h===7)map.push(map.shift())
 const change=h===3||h===7&&step>=2
 if(change)map[map.indexOf(4)]=5
 const notice=step===0?[0,0,1,1,2,15,15,15][h]:h===7&&step===2?1:0
 return {map,notice,version:change?2:h===1?1:0}
}
function check(g,world){
 for(let [m,b,q] of g)if(!q&&sample(world,m)!==b)throw Error('certificate failed')
}
function execute(fn,t,g,world,left){
 const next=copy(g),ops=[]
 function budget(){if(ops.length>=2)throw Error('over gas')}
 function read(j){
  budget();if(!Number.isInteger(j)||j<0||j>=8)throw Error('bad read')
  ops.push({op:'read',j,val:world[j]});return world[j]
 }
 function cut(i,m){
  budget();if(!Number.isInteger(i)||i<0||i>2||!Number.isInteger(m)||m<1||m>15)throw Error('bad cut')
  const b=sample(world,m),[mask,byte,flag]=next[i]
  const kind=mask!==m?'redesign':byte!==b?'repair':flag?'renew':'repeat'
  ops.push({op:'cut',i,m,b,kind});next[i]=[m,b,0];return b
 }
 let at=-1,err=''
 try{at=fn(t,copy(g),left,read,cut);if(!Number.isInteger(at)||at<0||at>7)throw Error('bad answer')}
 catch(e){at=-1;err=e.message}
 return {at,ops,next,err}
}
function run(order,h,layout,j,persist=true,short=false,chooser=execute){
 let glyph=begin(layout),record=[]
 for(let step=0;step<(short?1:4);step++){
  const {map,notice,version}=scene(h,step,layout),input=glyph.map(([m,b,q])=>[m,b,+(q||!!(m&notice))])
  check(input,map)
  const job=(j+3*step)%8,t=worlds[version].jobs[job].t,id=order[step]
  const {at,ops,next,err}=chooser(workers[id],t,input,map,short?0:3-step)
  check(next,map)
  glyph=persist?next:input
  record.push({step,id,job,h,version,notice,map,input,next,at,ops,t,correct:map.indexOf(t),pass:map[at]===t,err})
 }
 return record
}
function match(t,g,j){return g.every(([m,b])=>parity(t&m)===((b>>j)&1))}
function baseline(mode){
 return (t,g,left,read,cut)=>{
 let k=2
 if(mode==='refresh')for(let i=0;i<3&&k;i++)if(g[i][2]){g[i][1]=cut(i,g[i][0]);g[i][2]=0;k--}
 const best=ports.filter(j=>match(t,g,j)),valid=g.filter(a=>!a[2])
 const candidates=mode==='keep'?best:[...new Set([...best,...ports.filter(j=>match(t,valid,j))])]
 if(!candidates.length)return 0
 if(mode==='read'&&valid.length===3&&best.length===1)return best[0]
 let i=0
 while(k&&i+1<candidates.length){
   if(read(candidates[i])===t)return candidates[i]
   i++;k--
 }
 return candidates[i]
 }}
