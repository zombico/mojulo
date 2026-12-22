function paint(c,r,t,m,track,detail){
const sky='#142b34',gold='#f5bb60',teal='#68d4bd',bone='#f5e4c5',pale='#a6bec0'
const w=r.winner,p=all[w?.id??0],active=!!w,left=w?.arm==="L"
const {gf,j,f}=motion(w,t)
const touching=active&&t>=0
const axis=track?.18:0
const P=([x,y,z])=>[170+y*330+x*198,447-242*z+x*63]
const L=(ps,col,width=1)=>{c.lineWidth=width;c.strokeStyle=col;c.beginPath();for(let v of ps)c.lineTo(...v);c.stroke()}
const poly=(ps,col)=>{c.fillStyle=col;c.beginPath();for(let v of ps)c.lineTo(...v);c.closePath();c.fill()}
const D=([x,y],s,k)=>{c.fillStyle=k;c.beginPath();c.arc(x,y,s,0,7);c.fill()}
const text=(s,x,y,k=pale,align='left',z=12)=>{c.fillStyle=k;c.textAlign=align;c.font='600 '+z+'px monospace';c.fillText(s,x,y)}
const path=(ps,k,v)=>L(ps.map(P),k,v)
const move=(v,x,y,z)=>add(v,[x,y,z])
const wrist=f.pos
const mirror=v=>[-v[0],v[1],v[2]]
c.fillStyle=sky;c.fillRect(0,0,500,500)
for(let i=0;i<500;i+=32){L([[i,0],[i,500]],'#1a333d');L([[0,i],[500,i]],'#1a333d')}
for(let z of [setup.low,setup.high]){
 let y=P([0,0,z])[1];c.setLineDash([4,5]);L([[65,y],[483,y]],'#65868d');c.setLineDash([]);text(z.toFixed(2)+' m',14,y+4)}
text(w?({R:'RIGHT',L:'LEFT',B:'BOTH'})[w.arm]+'   /   '+p.duration+' s':'REST',18,24,teal,'left',15)
text(active?(t<0?(t> -1/3?'REACH':p.stance?'APPROACH':'SET'):t===1?'HOLD':t===0?'READY':'LIFT'):'SET ASIDE',481,24,active?teal:gold,'right')
const stand=[0,.42,setup.low-.13],slide=[0,.42-p.draw,setup.low-.13]
path([move(stand,0,0,-.91),stand],'#486068',13)
path([move(stand,0,-.09,-.91),move(stand,0,.11,-.91)],'#859899',5)
path([move(stand,0,-axis,0),stand],track?teal:'#839ba0',6)
path([move(slide,-.2,0,0),move(slide,.2,0,0)],'#859899',7)
if(p.draw){let k=P(stand);text('−'+Math.round(p.draw*100)+' cm',k[0]+23,k[1]+36,teal)}
const foot=(side,col)=>{
 let a=j['ankle'+side],k=j['knee'+side],h=j['hip'+side]
 path([h,k,a],col,side==='L'?19:23)
 let toe=j['toe'+side]
 path([move(a,0,-.05,-.025),a,toe],col,10)
 if(gf.contacts[side])D(P(toe),4,teal)
 path([h,k,a],side==='L'?'#839399':'#bac9c5',4);D(P(k),5,bone)
}
foot('L','#3a5964')
let W=j.wristR,E=j.elbowR,farW=j.wristL,farE=j.elbowL
path([j.shoulderL,farE,farW],'#74919a',15);path([j.shoulderL,farE,farW],bone,3)
foot('R','#567984')
let shoulder=j.shoulderR,waist=j.navel,hip=j.pelvisHub
path([hip,waist,j.neckHub,j.headBase],'#8fada9',12)
poly([j.hipL,move(waist,-.12,0,0),j.shoulderL,j.shoulderR,move(waist,.12,0,0),j.hipR].map(P),'#2d535de8')
for(let i=1;i<8;i++){
 let q=mix(j.neckHub,waist,i/9),w=.15+.05*Math.sin(i*.56)
 path([move(q,-w,0,0),move(q,0,.076,-.04),move(q,w,0,0)],'#66858a',3)
}
path([j.shoulderL,waist,j.hipR],'#91bcb7',2);path([j.shoulderR,waist,j.hipL],'#e5926b',2)
path([j.shoulderL,j.neckHub,j.shoulderR],bone,4);path([j.hipL,hip,j.hipR],bone,6)
let [hx,hy]=P(j.headBase)
c.save();c.translate(hx,hy-14);c.rotate(.08+p.lean*.04)
D([0,0],24,'#c67d60');D([-20,-16],13,'#72818b')
poly([[-4,-20],[19,-10],[28,6],[22,7],[17,21],[7,23],[-7,12]],'#f4bf90')
poly([[-24,5],[-26,-12],[-15,-26],[6,-28],[22,-19],[22,-12],[5,-12],[-7,0],[-12,14]],'#425768')
L([[-15,-20],[-4,-15],[0,-9]],bone,3);D([15,0],2,sky);c.restore()
const box=(y,z)=>{
 let A=[-.18,y-.043,z],B=[.18,y-.043,z],C=[.18,y+.043,z],D0=[-.18,y+.043,z],low=q=>move(q,0,0,-.12)
 poly([A,B,low(B),low(A)].map(P),'#aa592f')
 poly([B,C,low(C),low(B)].map(P),'#d6883a')
 poly([A,B,C,D0].map(P),gold)
 for(let x of [-.138,0,.138])path([[x-.026,y,z],[x+.026,y,z]],'#4d3424',6)
 let [x0,y0]=P(C);text(m.toFixed(1)+' kg',x0+8,y0+13,gold)
}
box(wrist[1],wrist[2])
if(active&&w.arm!=="R")D(P(farW),8,bone)

path([shoulder,E,W],'#192d35',24);path([shoulder,E,W],bone,12)
if(touching&&detail&&!left){
 let {a,b,r:rad}=material(f),A=P(a),B=P(b),n=unit([B[1]-A[1],A[0]-B[0]])
 let edge=k=>profile.map((w,i)=>add(mix(A,B,i/9),mul(n,w*rad*240*k)))
 poly([...edge(1),...edge(-1).reverse()],'#d96747')
 for(let i=0;i<10;i++)L([edge(1)[i],edge(-1)[i]],'#fdac80',1)
 path([E,W],teal,6)
}
for(let u of [shoulder,E,W]){D(P(u),8,bone);D(P(u),4,sky)}
if(touching){
 let g=setup.g,a=f.acc[2],s=floors[p.stance],zc=pressure(p,f,m),[lo,hi]=bounds(p)
 L([P([0,lo,0]),P([0,hi,0])],teal,4);D(P([0,zc,0]),5,gold)
 let mm=1000*Math.min(zc-lo,hi-zc)
 text((mm>=0?'+':'')+mm.toFixed(1)+' mm',482,485,mm<0?'#ff9678':gold,'right',15)
 if(left){path([j.shoulderL,farE,farW],bone,12);path([j.shoulderL,farE,farW],teal,6);D(P(farW),8,bone)}
 let [u,v]=P(left?farW:W);L([[u,v+9],[u,v+15+m*(g+a)/p.hands*.52]],gold,2)
 text('FLOOR   /   '+floors[p.stance].label.toUpperCase(),18,485,teal)
}else if(active)text('ROOT '+Math.round(gf.gameplay.forward*1000)+' mm   /   PLANTED '+['L','R'].filter(s=>gf.contacts[s]).join(' + '),18,485,teal)
else text('LOAD STAYS ON SUPPORT',18,485,gold)
}
