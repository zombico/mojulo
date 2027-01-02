import {randomFrom} from './bellwater.mjs'
export function mesh(){
 const data=[],pi=Math.PI
 let X=0,Z=0,C=1,S=0
 function origin(x,z,a=0){X=x;Z=z;C=Math.cos(a);S=Math.sin(a)}
 function point(x,y,z){return [X+C*x+S*z,y,Z+C*z-S*x]}
 function tri(a,b,c,col,mode=0){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
  let i=y*w-z*v,j=z*u-x*w,k=x*v-y*u
  const n=Math.hypot(i,j,k)||1
  const lit=mode===3||mode===1?1:.74+.31*Math.max(0,(-.6*i+.70*j+.38*k)/n)+.08*Math.abs(j/n)
  const value=parseInt(col,16),r=(value>>16)*lit/255,g=(value>>8&255)*lit/255,f=(value&255)*lit/255
  for(const p of [a,b,c])data.push(p[0],p[1],p[2],r,g,f,mode)
 }
 function quad(a,b,c,d,col,m){tri(a,b,c,col,m);tri(a,c,d,col,m)}
 function box(x,y,z,w,h,d,col,m){
   const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,q=y+h
   const A=point(a,q,l),B=point(b,q,l),D=point(a,q,r),E=point(b,q,r)
   quad(A,D,E,B,col,m)
   if(!h)return
   const f=point(a,y,l),g=point(b,y,l),i=point(a,y,r),j=point(b,y,r)
   quad(i,j,E,D,col,m);quad(g,f,A,B,col,m);quad(f,i,D,A,col,m);quad(j,g,B,E,col,m)
   if(y>.3)quad(f,g,j,i,col,m)
 }
 function cone(x,y,z,r,s,h,col,count=8,m){
   let prev=point(x+r,y,z),top=point(x+s,y+h,z)
   for(let i=1;i<=count;i++){
    const a=i*2*pi/count,c=Math.cos(a),d=Math.sin(a),p=point(x+c*r,y,z+d*r),q=point(x+c*s,y+h,z+d*s)
    tri(prev,top,p,col,m);if(s){tri(p,top,q,col,m);tri(point(x,y+h,z),q,top,col,m)}
    prev=p;top=q
   }
 }
 return {data,point,origin,box,tri,quad,cone}
}
export function landscape(site,game){
 const {origin,box,cone,point:P,tri,quad,data}=mesh(),pi=Math.PI
 let rand=randomFrom(319)
 const pick=a=>a[Math.floor(rand()*a.length)],stone='f0d5a7',ink='203944',wood='794137',ivory='fff1c7',gold='ffb432'
 box(0,-1.38,0,830,0,830,'2989a3',1)
 // Folded ridges and snow caps ring the lake.
 for(let layer=0;layer<3;layer++)for(let k=0;k<39;k++){
    const a=(k+rand()*.7)*2*pi/39,d=215-layer*47+rand()*24,h=(36+rand()*52)*(1-layer*.32)
    origin(d*Math.sin(a),d*Math.cos(a),a)
    const R=38+rand()*21,peak=P(rand()*12-6,h,0)
    let old,tip
    for(let i=0;i<=11;i++){
      let u=i*2*pi/11,base=P(Math.cos(u)*R,-5,Math.sin(u)*R)
      const f=.58+rand()*.27
      const cap=base.map((v,k)=>v*(1-f)+peak[k]*f)
      const colour=pick([['6894ad','678198','859fae'],['41788a','427286','54808a'],['2c6165','38696b','448179']][layer])
      if(i){
       if(!layer&&h>50){quad(old,tip,cap,base,colour,4);tri(tip,peak,cap,'fff2d7',4)}
       else tri(old,peak,base,colour,4)
      }
      old=base;tip=cap
    }
 }
 origin(0,0)
 box(0,-4,0,90,3.85,70,'816956')
 box(0,-.28,0,90.3,.28,70.3,'cdb889')
 function pine(x,z,h){
   cone(x,.02,z,.25,.15,h*.4,'7c5038',6)
   const base=pick(['125657','174643','227061','226154'])
   for(let i=0;i<3;i++)cone(x,h*(.16+.21*i),z,h*(.233-i*.035),.04,h*.47,i===2?'39816a':base,8)
 }
 function lamp(x,z){
   cone(x,.06,z,.19,.1,3.25,ink,6);cone(x,3.2,z,.25,.36,.69,'ffcd66',6,2)
   cone(x,3.86,z,.48,.07,.34,ink,6)
 }
 function chalet(shop){
   const wall=pick(['ffcc83','ed8260','f5d5a2','f2a451','a4cdc2','efad96']),roof=pick(['c5432c','ab3427','21566a','bc4127'])
   const h=shop?6.55:pick([5.9,7.8,6.1]),w=3.32,d=3.18
   box(0,.05,0,w*2,h,d*2,wall);box(0,.06,0,6.76,.43,6.48,'ac7659')
   box(0,h-.11,0,6.93,.32,6.64,wood)
   const g=h+2.97
   for(let side of [-1,1]){
    const a=side*3.75,b=side*3.63
    tri(P(-w,h,side*d),P(w,h,side*d),P(0,g,side*d),wall)
    quad(P(0,g+.2,-3.68),P(0,g+.2,3.68),P(a,h-.12,3.68),P(a,h-.12,-3.68),roof)
    for(let k=0;k<8;k++){
     const x=side*(k+.45)*.46
     box(x,h+3.16-Math.abs(x)*.885,0,.08,.083,7.38,'803c32')
    }
    box(0,h+1,side*3.22,.69,.86,.16,ink)
    for(let x of [-2,0,2]){
     if(x||side<0){
      box(x,.71,side*3.2,1.34,1.56,.17,ink,2)
      box(x,1.37,side*3.31,1.42,.075,.08,ivory)
      box(x,.62,side*3.31,1.55,.14,.3,ivory)
     }
     box(x,h-2.41,side*3.22,1.16,1.67,.17,ink,2)
     box(x,h-2.5,side*3.32,1.43,.14,.3,ivory)
     box(x,h-2.4,side*3.33,.06,1.62,.09,stone)
     for(let k of [-1,1])box(x+k*.77,h-2.38,side*3.23,.33,1.51,.12,'26655d')
    }
    for(let x of [-1.58,1.58]){
     box(side*3.35,.95,x,.13,1.47,1.22,ink,2)
     box(side*3.35,h-2.47,x,.13,1.57,1.22,ink,2)
     box(side*3.43,h-2.5,x,.24,.16,1.44,ivory)
    }
   }
   box(0,g+.14,0,.24,.16,7.53,wood);box(1.8,h+.9,-1.6,.82,2.47,.94,stone)
   box(1.8,h+3.36,-1.6,1,.22,1.1,wood)
   box(0,.09,3.27,1.25,2.5,.2,wood);box(0,1.42,3.39,.78,.88,.06,ink,2)
   box(.39,1.14,3.41,.13,.14,.09,gold)
   if(shop){
    for(let k=0;k<13;k++){
     const a=k*.5-3.25,col=k%2?'fff2cd':'cb3d2a'
     quad(P(a,2.93,3.21),P(a,2.48,4.5),P(a+.5,2.48,4.5),P(a+.5,2.93,3.21),col)
     box(a+.25,2.16,4.47,.5,.34,.09,col)
    }
   }else{
    box(0,2.64,3.53,2,.18,.73,wood)
    for(const x of [-2.68,2.68]){cone(x,.06,3.6,.32,.42,.59,'b54832');cone(x,.63,3.6,.48,.2,.54,'3a7654')}
   }
 }
 function belfry(){
  box(0,.08,0,5.9,1.25,5.9,'b67549');box(0,.11,0,5.35,13,5.35,'f9d893')
  for(const x of [-2.58,2.58])for(const z of [-2.58,2.58])box(x,.05,z,.48,13,.48,'df8653')
  for(let y of [4.3,8.7,12.9])box(0,y,0,5.91,.34,5.91,ivory)
  for(let y of [5.15,6.7])for(let x of [-1,1])box(x,y,0,.65,1.24,5.45,ink,2)
  box(0,.1,2.72,1.85,3.37,.18,wood)
  box(0,13.23,0,4.7,2.86,4.7,ink)
  for(let x of [-2,0,2])for(let z of [-2,0,2])box(x,13.24,z,.56,3,.56,stone)
  box(0,16.1,0,5.73,.42,5.73,wood)
  for(let i=0;i<4;i++){
   const pt=(x,y,d)=>P(x*Math.cos(i*pi/2)+d*Math.sin(i*pi/2),y+10.89,d*Math.cos(i*pi/2)-x*Math.sin(i*pi/2))
   for(let k=0;k<32;k++){
    const a=k*pi/16,b=a+pi/16
    for(let [r,z,col] of [[1.66,2.7,wood],[1.45,2.73,ivory]])tri(pt(0,0,z),pt(r*Math.cos(a),r*Math.sin(a),z),pt(r*Math.cos(b),r*Math.sin(b),z),col)
   }
   for(let a of [-.87,.95])quad(pt(0,-.1,2.76),pt(-.1,.06,2.76),pt(Math.sin(a),Math.cos(a),2.76),pt(.1,.05,2.76),ink)
   const tau=i*pi/2
   tri(P(0,22.5,0),pt(-3.3,5.57,3.3),pt(3.3,5.57,3.3),'22675d')
  }
  cone(0,22,0,.38,.06,2.6,gold);tri(P(0,24.5,0),P(0,23.26,0),P(2.5,23.82,0),'ef4828',3)
 }
 for(let i=0;i<game.plan.length;i++){
   const {x,z}=site.grid.cell(i),key=game.plan[i],around=site.grid.sides(i)
   origin(x,z);rand=randomFrom(game.seed*7921+i*21313)
   box(0,0,0,9.99,.055,9.99,key==='r'?'e2ccad':'hpst'.includes(key)?'97ac60':pick(['acbf69','a7be72','b5bc6e']))
   if(key==='r'){
    box(0,.056,0,6.27,.016,6.27,'7e8a87')
    const edges=around.filter(k=>game.plan[k]==='r')
    for(let j=0;j<4;j++)if(game.plan[around[j]]==='r'||i===4&&j===0){
      origin(x,z,j*pi/2)
      box(0,.056,4.06,6.27,.016,1.88,'7e8a87')
      if(edges.length>=3)for(let a=-2;a<=2;a++)box(a,.074,3.95,.52,0,1.34,'f8e7c3')
      else box(0,.076,3,.12,0,1.84,'f1c17c')
    }
    origin(x,z)
    if(i%2)lamp(4.1,4.1);else lamp(-4.13,-4.13)
   }else if(key==='.'||key==='p'){
     if(key==='p'){
       box(0,.056,0,2,.011,10,'ebcb97');box(0,.056,0,10,.012,2,'ebcb97')
       for(let a of [-2.94,2.94])for(let b of [-3.02,3.02])pine(a,b,4.2+rand()*4.75)
     }else{
       for(let j=0;j<16;j++){let a=rand()*9-4.5,b=rand()*9-4.5;cone(a,.055,b,.08,.021,.29,'739849',4);if(j%2)cone(a,.31,b,.123,.09,.11,j%3?ivory:gold,5)}
     }
   }else{
    origin(x,z,game.survey.frontage[i]*pi/2)
    box(0,.055,0,8.42,.045,8.45,'e5c093');box(0,.055,4.6,1.89,.026,.8,'e5c093')
    if(key==='t')belfry();else chalet(key==='s')
   }
 }
 origin(0,0)
 for(let i=0;i<17;i++)box(0,-.41,35.6+i*.61,5,.49,.58,i%2?'ae6543':'c48150')
 for(let z of [35.6,40,44.9])for(let x of [-2.36,2.36])cone(x,-1.5,z,.24,.23,2.41,wood)
 for(let i=0;i<11;i++){
  const u=(i+rand()*.38)*pi*2/11;origin(65*Math.cos(u),54*Math.sin(u),i*1.52)
  cone(0,-1.79,0,1.6,2.25,.89,i%2?'e96135':'e5b871',7,5)
  box(0,-.98,0,.13,6.8,.13,wood,5)
  tri(P(-.1,5.75,0),P(-.13,-.21,0),P(-2.9,-.14,0),ivory,5)
  tri(P(.18,4.14,0),P(.18,-.28,0),P(1.95,.31,0),i%2?'ef6840':'ffbb3e',5)
 }
 return data
}
