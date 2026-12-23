function paint(c,a,m,threads){
const W=790,H=660,sea='#57d7c3',gold='#ffc465',white='#fff0ce',ink='#10232c',fog='#8ca6a8'
const P=([x,y,z])=>[165+585*(y+.5*x),50+(1.63-z)*585+80*x]
const line=(pts,color,width=1)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();for(let p of pts)c.lineTo(...p);c.stroke()}
const disc=([x,y],r,k)=>{c.fillStyle=k;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
const text=(s,x,y,k=white,size=14,align='left')=>{c.fillStyle=k;c.font='600 '+size+'px monospace';c.textAlign=align;c.fillText(s,x,y)}
const path=(pts,k,w)=>line(pts.map(P),k,w)
const {j,shape}=a,S=j.shoulderR,E=j.elbowR,R=j.wristR
c.lineJoin=c.lineCap='round'
c.fillStyle=ink;c.fillRect(0,0,W,H)
for(let i=20;i<W;i+=32)line([[i,0],[i,H]],'#1a323b')
for(let i=20;i<H;i+=32)line([[0,i],[W,i]],'#1a323b')
text('VAJRA   /   RIGHT ARM',26,35,fog)
let [sx,sy]=P(get(0)),[x,y]=P(R)
line([[sx-27,sy+20],[sx+28,sy+20]],a.grip<1?sea:fog,5)
for(let n=-20;n<=21;n+=10)line([[sx+n,sy+23],[sx+n-8,sy+32]],fog)
line(Array.from({length:81},(_,i)=>P(get(24+Math.round(i*1.5)))),'#557476',2)
for(let [k,t] of [['hipL','pelvisHub'],['hipR','pelvisHub'],['shoulderL','neckHub'],['neckHub','shoulderR'],['neckHub','navel'],['navel','pelvisHub'],['headBase','neckHub']])path([j[k],j[t]],'#58727a',10)
for(let key of ['hipR','hipL','shoulderL','neckHub','navel','pelvisHub'])disc(P(j[key]),11,'#91a3a1')
const [hx,hy]=P(j.headTop)
c.beginPath();c.ellipse(hx,hy+33,43,57,-.1,0,Math.PI*2);c.strokeStyle='#52717a';c.lineWidth=3;c.stroke()
for(let i=0;i<8;i++){let [u,v]=P(between(j.neckHub,j.navel,i/10+.12));c.beginPath();c.ellipse(u+12,v,66+23*Math.sin(i*.42),14,.11,0,7);c.strokeStyle='#34535c';c.stroke()}
path([j.shoulderL,j.navel,j.hipR],'#6680a0',2);path([S,j.navel,j.hipL],'#c38770',2)
text('TRUNK',24,416,fog);text('PELVIS',24,556,fog)
const fore=unit(minus(R,E)),out=unit(cross(minus(E,S),fore)),front=unit(cross(out,fore))
const vec=(p,v,k)=>plus(p,times(v,k))
for(let d of [-1,1])path([vec(E,out,d*.009),vec(between(E,R,.58),out,d*.017),vec(R,out,d*.012)],'#d5c5a2',9)
path([S,E],white,15)
for(let [u,v,w] of [[S,E,17],[E,R,14]]){disc(P(u),w,'#e9d8af');disc(P(v),w,'#e9d8af')}
for(let [i,k,h,r] of hand)disc(P(vec(vec(vec(R,out,i),fore,k),front,h)),r*635,'#ead9b7')
function spindle(start,finish,r,red){
 let [u,v]=P(start),[f,g]=P(finish),theta=Math.atan2(g-v,f-u),l=Math.hypot(g-v,f-u)
 c.save();c.translate(u,v);c.rotate(theta)
 let fill=c.createLinearGradient(0,-r,0,r);[red?'#86372e':'#1d7976',red?'#fc9970':'#89dbbe',red?'#b84631':'#2c978e',red?'#702e29':'#195955'].forEach((k,i)=>fill.addColorStop(i/3,k))
 let edge=(n)=>profile.map((a,i)=>[l*i/9,r*a*n])
 c.fillStyle=fill;c.beginPath();for(let b of [...edge(1),...edge(-1).reverse()])c.lineTo(...b);c.closePath();c.fill()
 for(let n=-.9;n<1;n+=.18)line(edge(n),'#ffe0b447',1)
 if(red)profile.forEach((q,i)=>line([[l*i/9,-r*q],[l*i/9,r*q]],'#ffeba276',1))
 c.restore()
}
spindle(between(E,R,.05),between(E,R,.94),14,false)
spindle(shape.start,shape.finish,585*a.radius,true)
if(threads)for(let [i,path1] of a.strands.entries())path(path1,i%2?gold:sea,2)
for(let [i,key] of route.entries()){
 let [u,v]=P(j[key]);if(i){let prev=P(j[route[i-1]]);line([[u,v],prev],'#ffe0af88',1.5)}
 if(i===1||i===2){let r=22+Math.min(25,len(a.moments[i])*1.2);c.strokeStyle=gold;c.lineWidth=3;c.beginPath();c.arc(u,v,r,-1.4,-1.4+Math.min(5.8,len(a.moments[i])*.35));c.stroke()}
 disc([u,v],6,ink);disc([u,v],3,gold)
}
disc([x,y],18,gold);disc([x,y],12,ink);text(m.toFixed(1),x,y+4,white,11,'center')
function arrow(start,v,color){
 let [px,py]=start,[dx,dy]=v,th=Math.atan2(dy,dx)
 c.save();c.translate(px,py);c.rotate(th)
 let L=Math.hypot(...v);line([[0,0],[L,0]],color,3);line([[L-7,-5],[L,0],[L-7,5]],color,3);c.restore()
}
const [tx,ty]=P(plus(R,times(a.F,.005)))
if(len(a.F)>.01)arrow([x,y],[tx-x,ty-y],gold)
if(a.support[2]>.01)arrow([sx+35,sy+28],[0,-3.3*a.support[2]],sea)
text('WRIST   '+len(a.F).toFixed(1)+' N',759,y+10,gold,14,'right')
text('ELBOW',P(E)[0]-18,P(E)[1]+54,white)
text('SHOULDER',P(S)[0]+25,P(S)[1]-22,white)
text((a.i<24?'TAKE LOAD':a.i<144?'LIFT':a.i<216?'HOLD':a.i<336?'LOWER':'SET DOWN'),762,36,sea,16,'right')
text('SUPPORT   '+a.support[2].toFixed(1)+' N',sx-182,sy+55,sea,13)
}
