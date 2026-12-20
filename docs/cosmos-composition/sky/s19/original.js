const N=plan.nodes,route=[...Object.values(N).slice(0,-1),[15.7,5.4,-11.38],[17.65,5.4,-11.38],[17.88,5.4,-10.26],N.bell],lower=[N.east,[9,0,3.1],[13.55,0,4.8],[13.55,0,6.6],[12.5,0,6.6],[4.5,-4.5,6.6],[3,-4.5,6.6],[3,-4.5,-4]]
group='market'
deck([-9.96875,0,-1],X,8.0625,20,5.4)
group='trail'
plate([[-14,9],[-5.9375,9],[-6,9.5],[-9.8,12],[-14.5,13],[-17,15.6],[-19,13],[-16,10.2],[-14,10]],0,5.6)
group='plaza'
const piazza=[[5.9375,-1.4],[6.55,-4],[9,-6],[12,-6.5],[16,-6.2],[19.65,-5.7],[22.3,-4],[23,-.2],[23,5],[21,8.5],[18,10],[14.5,9.4],[12.5,8],[12.5,5.5],[9,5.5],[7,4],[5.9375,1.3]]
plate(piazza,0,5.45)
function edge(a,b,y=0,w=.31,h=.22){
 let A=[a[0],y,a[1]],B=[b[0],y,b[1]],d=unit(sub(B,A)),L=hypot(...sub(B,A)),n=Math.ceil(L/.9)
 for(let j=0;j<n;j++)box(mix(A,B,(j+.5)/n),L/n-.012,h,w,d,rand(.9,1.05),.028)
}
for(let i of [0,1,2,3,4,7,8,9,10,11,13,14,15])edge(piazza[i],piazza[i+1])
for(let [a,b] of [[-10.9,-1.1],[1.1,8.7]])fence([-6.09,0,a],[-6.09,0,b],.71,2.25)
fence([-6.09,0,8.7],[-10.2,0,11.7],.69,2.1)
fence([-10.2,0,11.7],[-14.8,0,12.76],.69,2.1)
group='bridge'
const L=5.9375,crest=x=>.42*(1-(x/L)**2),soffit=x=>-.2-3.95*(1-sqrt(max(0,1-(x/L)**2)))
for(let i=0;i<36;i++){
 let a=L*(i/18-1),b=L*((i+1)/18-1)
 let section=(x,s)=>[[x,crest(x),-s],[x,crest(x),s],[x,soffit(x),s],[x,soffit(x),-s]]
 let u=section(a,.965),v=section(b,.965)
 face([u[0],u[1],v[1],v[0]])
 detail(()=>quad(u[0],u[1],v[1],v[0]))
 for(let j=1;j<4;j++){let k=(j+1)%4;quad(u[j],u[k],v[k],v[j],.88)}
 detail(()=>{
 for(let sign of [-1,1]){
  const rim=(x,t)=>[[x,soffit(x),sign*.96],[x,soffit(x)+.38,sign*.96],[x,soffit(x)+.38,sign*t],[x,soffit(x),sign*t]]
  let r=rim(a+.007,1.02),s=rim(b-.007,1.02)
  band(r,s,rand(.92,1.08));cap(r);cap(s)
  beam([a,crest(a)+.06,sign*.86],[b,crest(b)+.06,sign*.86],.21,.13,.97)
 }
 for(let j=0;j<3;j++)beam([a+.007,crest(a)+.009,(j-1)*.5],[b-.007,crest(b)+.009,(j-1)*.5],.489,.024,rand(.96,1.04))
 })
}
for(let z of [-.86,.86]){
 for(let i=0;i<12;i++){
  let a=L*(i/6-1),b=L*((i+1)/6-1)
  beam([a,crest(a)+.66,z],[b,crest(b)+.66,z],.103,.085)
  box([a,crest(a),z],.1,.68,.1)
 }
 for(let x of [-L,L]){
  box([x,0,z],.36,.86,.36,X,.97,.025)
  box([x,.86,z],.47,.15,.47,X,1,.04)
 }
}
function flight(A,B,n,inset,tail,width,base){
 let d=unit([B[0]-A[0],0,B[2]-A[2]]),r=side(d),len=hypot(A[0]-B[0],A[2]-B[2])-inset-tail,g=len/n,dy=(B[1]-A[1])/n
 const point=(i,j=0)=>up(at(A,d,inset+i*g,r,j),i*dy)
 for(let i=0;i<n;i++){
  let p=up(point(i+.5),abs(dy)*.5)
  deck(p,d,g,width,p[1]-base,rand(.94,1.02))
  detail(()=>box(up(plus(p,mul(d,-Math.sign(dy)*(g/2-.03))),-.042),.088,.05,width,d,1,.009))
 }
 for(let s of [-1,1]){
  const a=point(0,s*(width/2-.08)),b=point(n,s*(width/2-.08))
  beam(up(a,.78),up(b,.78),.18,.14)
  beam(up(a,.39),up(b,.39),.14,.73,.94)
  for(let u of [a,b]){box(u,.26,1,.26,d,.94);box(up(u,1),.35,.12,.35,d,1,.024)}
 }
}
group='ascent'
flight(N.foot,N.elbow,16,.8,.8,1.94,-.03)
flight(N.elbow,N.terrace,14,.8,.8,1.94,-.04)
deck(N.elbow,X,2.26,1.6,3)

group='terrace'
plate([[14,-14.46],[21.8,-14.46],[21.8,-9.54],[17.77,-9.54],[16.78,-10.75],[15.76,-9.05],[14,-9.54]],5.4,6.5)
fence([14.18,5.4,-9.68],[14.18,5.4,-14.2])
fence([17.65,5.4,-9.68],[21.6,5.4,-9.68])
fence([21.6,5.4,-9.68],[21.6,5.4,-14.2])
group='water stair'
flight(lower[4],lower[5],25,0,0,1.88,-5.4)
group='undercroft'
deck([3.275,-4.5,6.6],X,2.45,2.12,1.2)
deck([3,-4.5,.24],X,1.8,10.6,1.2)
for(let k=0;k<2;k++)fence([2.18,-4.5,k?1.2:-5],[2.18,-4.5,k?7.36:-1.2],.67,2.3)
group='river'
box([0,-5.38,-2],52,.45,114,X,.88)
detail(()=>{
for(let i=0;i<70;i++){
 let z=rand(-31,23),x=rand(-5.8,6)
 if(abs(z)<2||x>1.2&&z<9&&z>-6)continue
 rock([x,-5.37,z],rand(.35,1.3),rand(.44,1.58),rand(.58,1.72))
}
})
group='arcade'
const ridge=-11.66
for(let i=0;i<=6;i++){
 let z=7.6-i*2.9
 for(let x of [-13.91,-9.41]){
  let p=[x,0,z]
  box(p,.245,3.38,.245,X,.91);obstacle(p,.42,.42)
  box(p,.45,.42,.45,X,.96,.04)
  box(up(p,2.95),.39,.17,.39,X,1,.033)
  for(let s of [-1,1])beam(up(p,2.52),[x,3.15,z+s*.75],.12,.13,.92)
 }
 beam([-14.35,3.27,z],[-8.92,3.27,z],.22,.23,.93)
 beam([-14.31,3.37,z],[ridge,4.59,z],.175,.19,.95)
 beam([-9,3.37,z],[ridge,4.59,z],.175,.19,.95)
 if(i===6)continue
 let p=[-11.48,0,z-1.46]
 obstacle(p,1.42,2.49)
 box(up(p,.82),1.36,.165,2.44,X,.96,.035)
 for(let s of [-1,1])for(let h of [-1,1])box(plus(p,[s*.53,0,h*1]),.105,.87,.11)
 detail(()=>{
  for(let j=0;j<4;j++){
   let q=up(plus(p,[0,0,(j-1.5)*.564]),1)
   box(q,1.16,.082,.51,X,.9)
   for(let k=0;k<4;k++)rock(plus(q,[rand(-.3,.3),.07,rand(-.14,.14)]),.14,.17,.135,1,6)
  }
  let l=[-9.61,2.31,z-1.45];rod(l,up(l,.96),.017);rod(l,up(l,.38),.155,.155,8);box(up(l,.38),.36,.073,.36)
 })
}
group='roof'
for(let s of [-1,1]){
 let a=[ridge,4.65,-10.56],b=[ridge+s*3.04,3.27,-10.56],c=plus(b,[0,0,18.97]),d=plus(a,[0,0,18.97])
 face([a,b,c,d],'roof')
 detail(()=>quad(a,b,c,d))
 band([a,b,c,d],[a,b,c,d].map(p=>up(p,-.15)));quad(...[a,b,c,d].map(p=>up(p,-.15)))
 beam(b,c,.17,.22,.94)
 detail(()=>{
 for(let j=0;j<=95;j++){let h=j*.1994;rod(plus(a,[0,0,h]),plus(b,[0,0,h]),.079,.094,6,.98)}
 for(let j=1;j<10;j++)beam(up(mix(a,b,j/10),.045),up(mix(d,c,j/10),.045),.045,.043)
 })
}
rod([ridge,4.71,-10.7],[ridge,4.71,8.56],.165)
for(let x of [-13.89,-9.4])beam([x,3.14,-10.41],[x,3.14,8.26],.225,.235,.91)
function crate(p,w){
 box(p,w,w,w,X,.87,.03);obstacle(p,w+.06,w+.06)
 detail(()=>{for(let y of [.08,w-.1])box(up(p,y),w+.05,.091,w+.05)
 for(let j of [-1,1])for(let k of [-1,1])box(plus(p,[j*w*.46,0,k*w*.46]),.12,w+.02,.12)})
}
group='stock'
for(let p of [[-10.8,0,8.04],[-12,0,8.1],[-10.64,0,-9.38],[20,0,6.8],[20.8,0,6.5],[20.35,.77,6.7]])crate(p,.77)
group='maple'
const root=[12.6875,0,1.03125]
obstacle(root,0,0);blocks.at(-1).radius=1.97
rod(root,up(root,.44),1.89,1.89,30,.84)
for(let j=0;j<24;j++)box(plus(root,mul(dir(tau*j/24),1.77)),.47,.52,.38,dir(tau*j/24+PI/2),rand(.94,1.04),.037)
let fork=plus(root,[-.36,1.85,.17])
rod(root,up(root,1.1),.61,.35,10,.87)
rod(up(root,.8),fork,.38,.31,9,.87)
for(let j=0;j<11;j++){
 let d=dir(j*2.4),p=plus(up(fork,rand(.55,1.3)),mul(d,rand(.7,1.5))),q=plus(up(p,rand(.62,1.35)),mul(d,rand(.55,1.65)))
 rod(fork,p,.23,.132,7,.85);rod(p,q,.15,.084,7,.89)
 for(let k=0;k<3;k++){
  let tip=plus(up(q,rand(.1,.9)),mul(dir(j*2.4+rand(-1.6,1.6)),rand(.56,1.14)))
  rod(q,tip,.085,.032,6,.86)
  rock(up(tip,-.13),1.18,.96,1.11,.97,7)
  detail(()=>{for(let h=0;h<19;h++){
   let a=rand(0,tau),r=rand(.38,1.43),pt=plus(up(tip,.57-.31*r*r+rand(-.19,.27)),mul(dir(a),r))
   rock(pt,rand(.24,.49),rand(.27,.6),rand(.23,.48),rand(.91,1.06),5)
  }})
 }
}
rock([12.4,4.75,1.34],2.12,1.56,2.25,1)
group='belfry'
const tower=[19.7,5.4,-12.83]
box(tower,3.25,1.5,3.25);obstacle(tower,3.4,3.4)
for(let y of [.1,1.36,4.55,4.82])box(up(tower,y),3.53,.22,3.53,X,.97,.05)
for(let s of [-1,1])for(let k of [-1,1]){
 let p=plus(tower,[1.235*s,1.5,1.235*k])
 box(p,.78,3.19,.78)
 for(let h of [.05,1.9])box(up(p,h),.95,.19,.95,X,.98,.035)
}
for(let j=0;j<4;j++){
 let n=dir(j*PI/2),r=side(n)
 for(let h=0;h<16;h++){
  const arc=(i,v)=>{let x=i/8-1;return up(at(tower,n,v,r,x),3.38+sqrt(max(0,1-x*x)))}
  let a=arc(h,1.61),b=arc(h+1,1.61),q=[a,b,arc(h+1,1.14),arc(h,1.14)]
  band(q,q.map(p=>[p[0],10,p[2]]));cap(q)
  detail(()=>beam(plus(a,mul(n,.02)),plus(b,mul(n,.02)),.155,.15))
 }
}
let bell=up(tower,2.16)
rod(bell,up(bell,1.26),.62,.35,20,.8);rod(bell,up(bell,.12),.73,.67,20,.85);rod(up(bell,1),up(bell,2.6),.12)
let top=up(tower,7.19)
for(let j=0;j<4;j++){
 let n=dir(j*PI/2),r=side(n),a=at(up(tower,5.06),n,2.07,r,-2.07),b=at(up(tower,5.06),n,2.07,r,2.07)
 tr(a,b,top,.93);beam(a,b,.17,.15);rod(a,top,.084)
 detail(()=>{for(let i=1;i<14;i++)rod(mix(a,b,i/14),top,.046,.018,5)})
}
rod(top,up(top,.76),.1,.01);rod(up(top,.15),up(top,.45),.19,.14)
group='karst'
function crag(x,z,y,w,l,h,n,lean=0){
 let height=h/n,shift=rand(0,.6)
 for(let i=0;i<n;i++){
  let a=i/n,k=1+rand(-.087,.08),p=[x+lean*a,y+i*height,z]
  let r=ring(p,w*k,l*k,11,shift+rand(-.09,.09)).map(q=>mix(p,q,rand(.88,1.08)))
  const strata=(v,t)=>r.map(q=>up(mix(p,q,t*rand(.97,1.03)),height*(v+rand(-.075,.075))+.087*(q[0]-x)))
  let first=strata(-.24,.91),b=strata(.09,1),c=strata(.85,.995),last=strata(1.18,.92)
  let shade=rand(.89,1)
  band(first,b,shade);band(b,c,shade);band(c,last,shade);cap(first,shade);cap(last,shade)
 }
}
for(let j=0;j<8;j++){
 let z=9-j*3.62
 crag(-20,z,-5.5,5,4,rand(20,29),9,1.85)
 if(j<6)crag(-17.4,z,5.15,5.3,4.6,rand(10,17),7,2.5)
}
for(let j=0;j<8;j++)crag(28.9,10-4*j,-5.8,5.2,4.6,rand(16,29),10,-.7)
for(let s of [-1,1])for(let j=0;j<9;j++){
 let z=-16.6-j*4.2,x=s*(10+2*sin(j*1.18))+(s>0?4:0)
 crag(x,z,-5.9,s>0?7.1:5.7,4.9,rand(20,37),11)
 crag(x+s*9,z-4,-5.6,7.5,6,rand(25,40),11)
}
crag(0,-57,-6,22,6,39,10)
for(let i=0;i<5;i++)crag(9.7+i*2.67,-12.6,-5.7,3.4,3.6,i<2?rand(9,11):8.04,6)

crag(22.75,-8,-5,1.19,3.43,8.1,5)
for(let i=0;i<4;i++)crag(-8.7-i*2,-13,-5.65,2,2.05,rand(9,14),6)
for(let j=0;j<6;j++)crag(-19+j*2,19-j*.49,-5.76,2.29,1.5,rand(5,7.5),4)
group='cascade'
for(let i=0;i<13;i++){
 let q=rand(-.98,.98)
 let path=[[-7.7,7,-14+q],[-6,6.5,-13+q],[-5,3,-12+q],[-4.55,2.76,-12+q],[-3.6,-1,-11.5+q],[-2.8,-1.6,-11+q],[-2.1,-5.1,-10+q]]
 for(let j=1;j<path.length;j++)rod(path[j-1],path[j],.15,.23,6,1.04)
}
group='bank'
detail(()=>{
 for(let i=0;i<170;i++){
  let z=rand(-12,9),s=R()<.5?-1:1,x=s*6.65
  if(s>0&&z>1)continue
  rock([x,rand(-5.7,-2.6),z],rand(.65,1.47),rand(.8,2.32),rand(.7,1.6))
 }
 for(let i=0;i<90;i++){
  let x=rand(-15,-7.6),z=13.5-(x+15)*.36
  rock([x,-.64,z+rand(.46,1.65)],rand(.32,1.11),rand(.68,2.1),rand(.42,.84))
 }
})
// Outer slopes close the reverse view. Preserve the upstream opening.
for(let j=0;j<11;j++){
 let z=22+j*3.7
 for(let s of [-1,1])crag(s*(14+4*sin(j*.7)),z,-6,6,4.6,j===0?6.6:j===1?7:rand(10,19),6)
}
crag(-2,54,-6,21,6,24,8)
for(let j=0;j<8;j++)crag(32,14-j*4,-6,6,5,25,9)
for(let j=0;j<7;j++)crag(-26,13-j*5,-6,7,5,28,8)
for(let j=0;j<4;j++)crag(-14.9,5-j*4.6,5.34,5.8,4.15,9,5,1.5)
for(let i=0;i<4;i++)crag(13+i*2,-9.5,-5.6,2.4,1.47,8.08,5)
for(let i=0;i<8;i++)crag(14+i*1.3,8.98+sin(i*.45)*1.7,-5.9,1.84,1.41,5.81,4)
for(let j=0;j<5;j++)crag(-11+j,12.25-j*.57,-5.7,1.9,1.4,4.94,4)
for(let i=0;i<4;i++)crag(4.91+i*1.5,8.69,-5.74,1.51,1.5,1.57+.67*i,3)
for(let j=0;j<6;j++)crag(-6+j*.47,-14.8,-5.65,1.65,2,9-j*1.53,4)
detail(()=>{
 for(let j=0;j<6;j++){
  let x=5.48+j*1.29
  rock([x,-5.16,7.7],.93,.7+j*.59,.49,.93)
 }
 for(let j=0;j<46;j++){
  let a=tau*j/46
  rock([12.54+3.18*cos(a),3.47+rand(-.4,.43),1+2.3*sin(a)],.88,1.01,.75,1,7)
 }
 for(let j=0;j<80;j++){
  let a=rand(0,tau),r=rand(.3,3.65)
  rock([12.52+r*cos(a),5.78-r*.32+rand(-.4,.46),1+r*.77*sin(a)],.91,rand(.42,1.12),.72,rand(.95,1.06),7)
 }
 for(let i=0;i<14;i++){
  let q=rand(-1,1),x=rand(-.28,.28)
  let path=[[-7.7+x,7.1,-14+q],[-5.78+x,6.68,-13+q],[-4.85+x,3.17,-12+q],[-4.35+x,2.91,-12+q],[-3.42+x,-.98,-11.5+q],[-2.52+x,-1.44,-11+q],[-1.99+x,-5,-10+q]]
  for(let j=1;j<path.length;j++)rod(path[j-1],path[j],.175,.25,6,1.04)
 }
})
// Shallow masonry joints are visual. The slab underneath carries every step.
detail(()=>{
 function paving(poly,w,h){
  const inside=(x,z)=>poly.reduce((q,[u,v],i)=>{
   const [a,b]=poly[(i+1)%poly.length]
   return (v>z)!=(b>z)&&x<(a-u)*(z-v)/(b-v)+u?!q:q
  },false)
  let xmin=min(...poly.map(p=>p[0])),xmax=max(...poly.map(p=>p[0])),zmin=min(...poly.map(p=>p[1])),zmax=max(...poly.map(p=>p[1]))
  for(let z=zmin;z+h<=zmax+.001;z+=h){
   let x=xmin+rand(0,w*.45)
   for(;x<xmax;){
    let dx=w*rand(.74,1.23)
    if([[.01,.01],[.01,h-.01],[dx-.01,h-.01],[dx-.01,.01]].every(([a,b])=>inside(x+a,z+b)))box([x+dx*.5,-.029,z+h*.5],dx-.012,.041,h-.012,X,rand(.945,1.04),.018)
    x+=dx
   }
  }
 }
 paving(piazza,1.12,.71);paving([[-14,-11],[-5.94,-11],[-5.94,9],[-14,9]],.97,.67)
 for(let i=0;i<42;i++){
  const z=-10.98+i*.472
  for(let j=0;j<4;j++)box([-5.958,-.51-j*.55,z],.125,.5,.459,X,rand(.89,1),.024)
 }
 for(let j=0;j<20;j++){
  let p=[-7.9+rand(-.27,.44),7.03,-14+rand(-1.42,1.42)]
  let end=[-4.93+rand(-.52,.36),2.9,p[2]+2.27]
  let q=plus(p,[2.95,0,1.6])
  for(let k=1;k<=10;k++){
   const curve=t=>mix(mix(p,q,t),mix(q,end,t),t)
   rod(curve((k-1)/10),curve(k/10),.163,.163,6,1.02)
  }
 }
 for(let i=0;i<40;i++)rock([-4.64+rand(-.45,.6),2.29+rand(-.3,.4),-12+rand(-1.74,1.74)],.72,.67,.72,1)
 for(let i=0;i<48;i++)rock([-2+rand(-.77,1.4),-5.26,-10+rand(-2,1.85)],.73,rand(.42,.9),.65,1.04)
})
