function paint(c,snap,cue){
const sky='#142b34',gold='#f5bb60',teal='#68d4bd',bone='#f5e4c5',pale='#a6bec0'
const {gf,j,f,p}=articulateCase(snap)
const touching=snap.grip>=1,axis=0,track=false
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
text(snap.grip===2?'BOTH HANDS':snap.grip>1?'REGRIP':snap.grip===0?'REST':'RIGHT HAND',16,25,teal,'left',14)
text(snap.state==='Hold'&&snap.height<.319?'STILL ON TRAY':snap.state.toUpperCase(),482,25,gold,'right',14)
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
 const blue=cue.colour==='Blue'
 poly([A,B,low(B),low(A)].map(P),blue?'#3579ae':'#bd692a')
 if(cue.shell==='Ribbed')for(let i=1;i<9;i++){
 let t=mix(A,B,i/9)
 path([t,low(t)],blue?'#98d5f1':'#ffe0a2',4)
 path([move(t,.013,0,0),move(low(t),.013,0,0)],blue?'#225678':'#97441f',2)
 }
 poly([B,C,low(C),low(B)].map(P),blue?'#225777':'#d6883a')
 poly([A,B,C,D0].map(P),blue?"#95d6ff":gold)
 for(let x of [-.138,0,.138])path([[x-.026,y,z],[x+.026,y,z]],'#4d3424',6)
 let [x0,y0]=P(C);text(Math.round(snap.height*1000)+' mm',x0+8,y0+13,gold)
}
box(wrist[1],wrist[2])
if(snap.grip===2)D(P(farW),8,bone)

path([shoulder,E,W],'#192d35',24);path([shoulder,E,W],bone,12)
if(touching){
 let {a,b,r:rad}=material(f),A=P(a),B=P(b),n=unit([B[1]-A[1],A[0]-B[0]])
 let edge=k=>profile.map((w,i)=>add(mix(A,B,i/9),mul(n,w*rad*240*k)))
 poly([...edge(1),...edge(-1).reverse()],snap.load>5?'#ee7949':'#965d51')
 for(let i=0;i<10;i++)L([edge(1)[i],edge(-1)[i]],'#fdac80',1)
 path([E,W],teal,6)
}
for(let u of [shoulder,E,W]){D(P(u),8,bone);D(P(u),4,sky)}
if(touching){
 const ends=snap.grip===2?[W,farW]:[W]
 for(let q of ends){
 let [x,y]=P(q),h=1.18*snap.F/ends.length
 if(h>1){L([[x,y-10],[x,y-10-h]],gold,3);L([[x-4,y-6-h],[x,y-11-h],[x+4,y-6-h]],gold,2)}
 }
}
text('PULL   '+snap.F.toFixed(1)+' N',16,483,gold,'left',15)
text('L + R   /   PLANTED',482,483,teal,'right')
}