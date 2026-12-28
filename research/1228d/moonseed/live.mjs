import {sites,outcome} from './garden.mjs'
import {input,worlds} from './inherited/model.mjs'
import {surfaceBudget} from '../../../world/render/surface-budget.mjs'
const W=1440,H=890,L=350,pi=Math.PI,tau=2*pi,{sin,cos,pow,abs,min,max,floor,exp,sqrt}=Math
let seed=59328
const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[floor(r()*a.length)],sat=t=>max(0,min(1,t)),ease=x=>sat(x)**2*(3-2*sat(x))
const make=(w=W,h=H)=>{const v=document.createElement('canvas');v.width=w;v.height=h;return v}
const screen=document.querySelector('#scene'),land=make(),water=make(),frame=make()
screen.width=W;screen.height=H
let c=land.getContext('2d')
const paint=(f,s,w)=>{if(f){c.fillStyle=f;c.fill()}if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke()}}
function path(p,f,s,w=1){const a=new Path2D(p);if(f){c.fillStyle=f;c.fill(a)}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(a)}}
function line(x,y,u,v,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);paint(null,col,w)}
function rect(x,y,a,b,f){c.fillStyle=f;c.fillRect(x,y,a,b)}
function dot(x,y,a,b,f,q=0,s=null,w=1){c.beginPath();c.ellipse(x,y,a,b,q,0,tau);paint(f,s,w)}
function colors(g,a){a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));return g}
const grad=(y,b,...a)=>colors(c.createLinearGradient(0,y,0,b),a)
let stamp=null
function light(x,y,a,b,col,k=1){
 if(stamp)return stamp.draw(c,x,y,a,b,col,k)
c.save();c.translate(x,y);c.scale(a,b);c.globalAlpha*=k;c.globalCompositeOperation='lighter';const g=colors(c.createRadialGradient(0,0,0,0,0,1),[col+'e0',col+'6a',col+'22',col+'08',col+'00']);rect(-1,-1,2,2,g);c.restore()}
function pine(x,y,h,col){
 c.save();c.translate(x,y);c.scale(h,h);rect(-.015,-.9,.03,.9,col)
 for(let k=0;k<13;k++){let u=k/13,a=.042+(.23+r()*.07)*u,b=-1+u*.8
 for(let s of [-1,1]){
 let w=a*s*(.69+r()*.46)
 path('M0 '+b+'l'+w+' '+(.093+u*.11)+'l'+(-w*.34)+' -.018l'+w*.16+' .05L0 '+(b+.10)+'Z',col)
 }}
 c.restore()
}
function skyline(){
 rect(0,0,W,L,grad(0,L,'#151431','#413563','#96648b','#ef958c','#ffd499'))
 for(let i=0;i<440;i++){let x=r()*W,y=r()*265;dot(x,y,.25+pow(r(),7)*1.2,.68,'#fff4db88')}
 light(519,179,414,312,'#fd7945',.54);light(519,179,181,181,'#ffac5e',.54)
 c.save();dot(519,179,100,100,grad(74,278,'#fffde3','#fff1b6','#ffca8d'));c.clip()
 for(let i=0;i<160;i++){dot(420+r()*202,80+r()*200,r()*20,r()*13,'#ec9c7e0c')}
 c.restore()
 for(let i=0;i<26;i++){
  let x=r()*W,y=66+r()*216,a=40+r()*232
  c.globalAlpha=.12+r()*.35
  for(let j=0;j<13;j++)dot(x+r()*a-a/2,y+r()*8-4,r()*a*.44,.2+r()*1.7,'#ffd5ac',-.027)
  c.globalAlpha=1
 }
 for(let j=0;j<5;j++){
  const top=['#a46686','#81547b','#56446a','#363558','#20223e'][j],bot=['#ed9891','#cf8590','#a26b85','#735177','#493957'][j]
  let yy=0
  c.beginPath();c.moveTo(-1,L)
  for(let x=0;x<=W+2;x+=2){
   const edge=min(1,abs(x-540)/420)
   yy=.86*yy+(r()-.5)*4.2
   const y=267+20*j-edge*(52+22*cos(.013*x+8*j)+16*sin(.023*x+j)+27*sin(.0064*x+7*j))+10*sin(x*.017+1.4*j)+yy-6*pow(cos(.042*x+j),5)
   c.lineTo(x,y)
  }
  c.lineTo(W,L);paint(grad(173,L,top,top,bot))
 }
 for(let i=0;i<100;i++){let x=r()*W,y=326+r()*25;dot(x,y,r()*180,r()*2.2,'#ffa18014')}
 for(let [x,y,a] of [[653,124,10],[687,98,8],[710,114,6],[750,83,5],[784,89,4]]){
 c.save();c.translate(x,y);c.rotate(-.26);c.scale(a,a);path('M-1 -.28Q-.32 -.36 0 .02Q.36 -.34 1 -.22Q.4 -.2 0 .26Q-.43 -.16 -1 -.28','#322541');c.restore()}
}
function lantern(x,y,k){
 c.save();c.translate(x,y);c.scale(k,k)
 line(0,-17,0,15,'#291930',1.6)
 dot(0,0,5.3,7.2,'#fc7134');rect(-3,-8,6,2,'#39192d');rect(-3,6,6,2,'#39192d')
 dot(0,0,3.8,5.5,'#ffde89');line(0,9,0,14,'#ff7e34',1.2);light(0,0,29,32,'#ff5720',.55);c.restore()
}
function house(x,y,s){
 c.save();c.translate(x,y);c.scale(s,s)
 for(let j=0;j<3;j++){
  const w=89-j*18,h= -j*54
  rect(-w,h-63,2*w,64,'#24152d')
  for(let i=0;i<7;i++){
   const b=(w*2-16)/7,u=-w+8+i*b
   rect(u,h-46,b-4,35,grad(h-46,h-9,'#c04037','#ffab50','#f26030'))
   for(let v=1;v<4;v++)rect(u+v*(b-4)/4,h-46,1,35,'#542030')
   for(let t=0;t<4;t++)rect(u,h-45+t*9,b-4,1.5,'#68212f')
   rect(u-5,h-49,3,45,'#a2372e')
  }
  rect(-w-12,h-4,2*w+24,6,'#100f22')
  for(let i=-w-12;i<w+12;i+=9)rect(i,h-17,2,14,'#100f22')
  rect(-w-14,h-17,2*w+28,3,'#30112b')
  rect(-w-14,h-17,2*w+28,.9,'#ffa15e')
  for(let t of [-1,1]){
   c.save();c.translate(0,h);c.scale(t,1)
   const u=w+35,tip=j===2?-135:-113
   path('M-1 '+tip+' Q'+w*.58+' -53 '+u+' -74 Q'+(w+28)+' -60 '+(w-10)+' -49 L-1 -49 Z',grad(-110,-49,'#151329','#302040','#100e21'))
   path('M0 -55 Q'+w+' -54 '+u+' -74',null,'#89505a',1.6)
   path('M0 '+tip+' Q'+w*.55+' -53 '+u+' -74',null,'#ba7480',1.8)
   for(let i=0;i<18;i++)line(i*w/17,-51-6*(i/17)**4,i*w/17-2,-48-6*(i/17)**4,'#cf6348',1)
   lantern(w+6,-40,.91)
   c.restore()
  }
  light(0,h-27,w*1.52,41,'#ff551a',.2)
 }
 line(0,-232,0,-291,'#21192e',3)
 for(let i=0;i<6;i++)dot(0,-249-6*i,8-i,2.2,'#2b1931')
 dot(0,-291,2.3,4.4,'#f9bb6d');c.restore()
}
function bank(){
 for(let i=0;i<145;i++){let x=r()<.5?750+r()*690:r()*310;pine(x,L,12+pow(r(),2)*max(18,(abs(x-800)*.22)), '#242039')}
 for(let i=0;i<63;i++){let x=985+r()*520;pine(x,L-9,32+pow(r(),3)*114,'#14162b')}
 house(1325,323,.47);house(1131,324,.78)
 for(let i=0;i<115;i++){
  let x=r()<.68?973+r()*487:r()*296
  dot(x,346-r()*10,5+r()*35,7+r()*18,'#13172c',r()*.5)
 }
 for(let x=0;x<W;x+=2){
  let q=(x-782)/223;if(abs(q)>1)continue
  let y=354-39*(1-q*q)
  rect(x,y,2,7+20*abs(q)**6,'#21172b');rect(x,y,2,1.6,'#e7784a');rect(x,y-9,2,2,'#431d30')
  if(x%14===0)rect(x,y-11,2,11,'#281931')
  if(x%70===0){rect(x-1,y-20,4,20,'#251629');lantern(x+1,y-21,.43)}
 }
 for(let i=0;i<37;i++){let x=180+r()*1160,y=343+r()*5;if(x>440&&x<820)continue;dot(x,y,r()*2.6+.4,1.2,'#ffba75');light(x,y,13,9,'#ff6935',.6)}
}
function bough(){
 c.save()
 function flowers(x,y,R,far){
 const shades=far?['#532545','#84334f','#b4475d','#dc5a69']:['#7e2a4b','#b63256','#cf4166','#ef6476','#fa8a91','#ffa6a0']
 for(let i=0;i<R*3.9;i++){
 let q=r()*tau,d=R*sqrt(r()),a=x+cos(q)*d*1.41,b=y+sin(q)*d*.76,v=1.1+r()*R*.16
 let tone=max(0,min(shades.length-1,floor((1-(b-y)/R+r()-.65)*shades.length*.64)))
 dot(a,b,v*1.15,v*.78,shades[tone],q)
 if(!far&&r()<.19){for(let k=0;k<5;k++)dot(a+2*cos(k*tau/5),b+2*sin(k*tau/5),2,1.6,'#ffb5aa',k*tau/5);dot(a,b,.9,.9,'#ffe6a2')}
 }}
 function branch(x,y,len,ang,w,it,far){
 const X=x+len*cos(ang),Y=y+len*sin(ang),d=(r()-.44)*len*.32
 const m=(x+X)/2,n=(y+Y)/2+d
 path('M'+x+' '+y+' Q'+m+' '+n+' '+X+' '+Y,null,far?'#2b172e':'#150f24',w)
 if(w>6)path('M'+x+' '+(y-w*.3)+' Q'+m+' '+(n-w*.3)+' '+X+' '+(Y-w*.3),null,'#642541',w*.1)
 if(it>0){
 branch(X,Y,len*(.68+r()*.2),ang+r()*.78-.3,w*.67,it-1,far)
 branch(m,n-d*.5,len*(.53+r()*.36),ang+r()*1.86-.99,w*.51,it-1,far)
 }else flowers(X,Y,9+r()*17,far)
 }
 c.lineCap='round'
 for(let k=0;k<2;k++){
  branch(-55,208,157,-.62,26,6,k===0)
  branch(-24,126,146,-.57,23,6,k===0)
  branch(-23,244,102,-.018,14,5,k===0)
 }
 path('M-12 424 Q69 268 43 181 L104 125 L16 166 L-30 269Z','#140e20')
 c.restore()
}
skyline();bank();bough()
c=water.getContext('2d',{willReadFrequently:true})
c.drawImage(land,0,0)
for(let i=0;i<H-L;i++){
 let s=i/(H-L),dy=1.27*i/(1+1.13*s)
 let y=L-1-dy+(r()-.5)*(2+s*7)
 let j=(r()-.5)*(7+s*38)+sin(i*1.34)*4
 c.drawImage(land,0,max(0,y),W,1,-24+j,L+i,W+48,1.15)
}
rect(0,L,W,H-L,grad(L,H,'#4c366047','#2b225677','#0b1736ec','#080e25'))
for(let j=0;j<6500;j++){
 let s=r(),x=W*r(),y=L+(H-L)*s
 dot(x,y,2+pow(r(),3)*(22+s*56),.1+r()*(.36+s*.83),pick(['#0b173342','#09132769','#65b5d01a','#ffa8bb1a','#94cff011']),r()*.011)
}
for(const [x,a,y,k] of [[517,1,90,1],[1134,.7,0,1],[1328,.3,0,.6],[777,.12,0,.3]]){
 for(let i=0;i<920;i++){
 let h=r()*(H-L-y),p=h/(H-L-y),u=x+(r()+r()+r()-1.5)*(45+97*p)*sqrt(a)
 c.globalAlpha=(1-p)**1.9*r()*k*.9
 dot(u,L+y+h,r()*(7+15*p)*sqrt(a),.2+r()*.8,a===1?'#fff5b1':'#ffad53')
 }
 c.globalAlpha=1
}
function leaf(x,y,w,angle,hue){
 c.save();c.translate(x,y);c.scale(w,w*.44);c.rotate(angle)
 dot(0,5/w,1.04,1.2,'#040f25bb')
 c.beginPath();c.moveTo(0,0);c.arc(0,0,1,.22,tau-.18);c.closePath()
 paint(grad(-1,1,...hue), '#74c6b357',1/w)
 for(let j=.32;j<tau-.2;j+=.43)line(0,0,.95*cos(j),.95*sin(j),'#90d1c027',.8/w)
 c.restore()
}
const map=p=>[p.x*90,L+p.y*45]
const padArt=input.pads.map((p,i)=>{let [x,y]=map(p),size=.47+.058*p.y
 return {x,y,size,seed:floor(r()*15000)}})
for(let {x,y,size} of padArt){
 for(let j=0;j<9;j++){
 let t=r()*tau,d=29+r()*64
 leaf(x+cos(t)*d*size,y+sin(t)*d*.47*size,(11+r()*23)*size,t,pick([['#30555e','#11233c'],['#43706f','#17364c'],['#2a4861','#14223d']]))
 }
}
for(let i=0;i<114;i++){
 let x=pow(r(),1.5)*W,y=L+r()*(H-L)
 let w=1.4+r()*4;dot(x,y,w,w*.44,pick(['#e595a8b4','#ff939bbb','#ffb191ab']),r()-.5)
}
const vignette=colors(c.createRadialGradient(684,407,205,690,420,875),['#09091800','#0c0a2000','#05061fc4'])
rect(0,0,W,H,vignette)
const pixels=c.getImageData(0,L,W,H-L),base=new Uint32Array(pixels.data.buffer)
const f=c.createImageData(W,H-L),dst=new Uint32Array(f.data.buffer)
const pin=make();c=pin.getContext('2d')
for(let k=0;k<2;k++){
 c.save();if(k){c.translate(W,0);c.scale(-1,1)}
 for(let i=0;i<115;i++){
 let x=r()*342,y=H+30-pow(1-x/360,2)*r()*207
 let d=x+96*(r()-.4),v=r()*64+55
 path('M'+x+' '+(H+15)+'Q'+x+' '+(y+13)+' '+d+' '+(y-v)+'Q'+(x+15)+' '+(y+12)+' '+(x+17)+' '+(H+15),pick(['#080f22','#0a1327','#101932','#0e1931']))
 if(i%7===0){let a=7*r()+5;dot(d,y-v,a*.31,a*1.4,'#38223a',.37);light(d,y-v,6,6,'#e87048',.42)}
 }
 c.restore()
}
for(let i=0;i<210;i++){let x=r()*W,d=r()*20;leaf(x,H+7+r()*32,12+d*2.2,r()*tau,['#1c3347','#090c21'])}
c=screen.getContext('2d',{alpha:false})
function pondSurface(sol,waking,pass){
 if(!waking){c.drawImage(water,0,0);return}
 if(pass)c.drawImage(water,0,0,W,L,0,0,W,L)
 else c.drawImage(water,0,0)
 const step=6,nx=W/step+1,ny=(H-L)/step+1
 const grid=pass?.grid??new Float32Array(nx*ny)
 if(!pass)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)grid[j*nx+i]=sol.rise(i*step/90,j*step/45)
 if(pass)dst.set(base)
 for(let y=0;y<H-L;y++){
  let iy=floor(y/step)*nx,v=(y%step)/step
  for(let x=0;x<W;x+=step){
   let i=iy+x/step, a=grid[i],b=grid[i+1],m=grid[i+nx],n=grid[i+nx+1],off=y*W+x
   if(!(a||b||m||n)){if(!pass)for(let k=0;k<step;k++)dst[off+k]=base[off+k];continue}
   let dx=((b-a)*(1-v)+(n-m)*v)*300
   for(let k=0;k<step;k++){
    let u=k/step,dy=((m-a)*(1-u)+(n-b)*u)*225
    dst[off+k]=base[max(0,min(H-L-1,floor(y+dy+.5)))*W+min(W-1,max(0,floor(x+k+dx+.5)))]
   }
  }
 }
 pass?.shade(f)
 c.putImageData(f,0,L)
}
function mix(a,b,u){
 let m=parseInt(a.slice(1),16),n=parseInt(b.slice(1),16)
 return 'rgb('+[16,8,0].map(k=>Math.round((m>>k&255)*(1-u)+(n>>k&255)*u)).join(',')+')'
}
function lotus(x,y,s,open,age,level,rand,special=false){
 seed=rand
 c.save();c.translate(x,y);c.scale(s,s)
 dot(0,0,46,11,'#01162b99')
 leaf(0,-1,43,2.95,['#4d9184','#114458'])
 if(open){
  light(0,-23,167,131,(special?'#128df4':'#ff4e28'),.54*open)
  light(0,0,104,27,(special?'#28ddff':'#ff9030'),.59*open)
  for(let i=0;i<32;i++){
   let d=r()*98;dot((r()-.5)*(12+d*.55),d+3,r()*14+1,.25+r(), 'rgba(255,173,103,'+open*(1-d/104)*.8+')')
  }
 }
 c.translate(0,-4)
 // At either endpoint the local petals have settled. Preserve the random
 // stream for live pollen and keep wave-driven transforms outside the tile.
 if(stamp && (open===0||open===1)){
  const key=[rand,open,level,special].join('/')
  seed=stamp.flower(c,key,ctx=>{
   const target=c
   try{c=ctx;corolla();return seed}finally{c=target}
  })
 }else corolla()
 function corolla(){
 function petal(theta,dist,width,j){
  c.save();c.rotate(theta)
  const l=dist*(.88+.19*r()),w=width
  const g=grad(-l,0,mix((special?'#c5ffff':'#fcd0e1'),j===0?(special?'#ecffff':'#fff5bb'):(special?'#f9ffff':'#fffde1'),open),mix((special?'#7acaff':'#bd85c2'),j===0?(special?'#60c8ff':'#ff9f88'):(special?'#87fff9':'#ffd671'),open),mix((special?'#285aaa':'#713976'),j===0?(special?'#4a4dea':'#ba355a'):(special?'#409ef5':'#fc7148'),open))
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-w*.97,-l*.23,-w,-l*.57,0,-l);c.bezierCurveTo(w*.73,-l*.56,w*1.04,-l*.24,0,0)
  paint(g,open>.38?'#fff6ba99':'#ffc7e58a',1.1)
  path('M0 -3Q'+(-.34*w)+' '+(-.48*l)+' 0 '+(-l),null,'#fffbda6a',.94)
  c.restore()
 }
 let m=1+open*.31
 for(let j=0;j<=level+1;j++){
  let n=j===0?7:5, z=1-j*.18
  for(let k=0;k<n;k++){
   let u=k%2===0?1:-1,a=u*(1-floor(k/2)/((n-1)/2))
   petal(a*(.38+1.04*open)*(1-.13*j),m*(34+11*abs(a))*z,(16+open*5)*z,j)
  }
 }
 if(open){
  light(0,-20,50,42,(special?'#35bcff':'#ff9d23'),.91*open)
  for(let k=0;k<16;k++){let x=r()*36-18,y=-23-r()*8;line(0,-6,x,y,'#fff192',1.1);dot(x,y,1.7,1.7,'#fffddc')}
 }
 for(let j=-1;j<=1;j+=2)petal(j*(.4+open*1.02),22+18*open,12,0)
 }
 if(open){
  for(let i=0;i<8+level*5;i++){
   let u=(age*.46+r())%1,a=r()*tau,q=(17+34*u)*cos(a+.84*u),v=-16-118*u+12*sin(a)
   let k=sin(u*pi)*open
   light(q,v,9,9,(special?'#3bbaff':'#ff8829'),k);dot(q,v,1.4*k,2.3*k,(special?'#baffff':'#fff7a2'),.3)
  }
 }
 c.restore()
}
function drawTrail(sol,t){
 const sources=[...sol.o.stones,...sol.list.map((p,i)=>({...p,at:sol.lit[i]})).filter(q=>q.at!==null)]
 for(let i=0;i<sol.list.length;i++){
  let end=sol.lit[i]
  if(end===null)continue
  let p=sol.list[i],s=sources.find(q=>{
   if(q.at>=end)return false
   let d=Math.hypot(q.x-p.x,q.y-p.y)
   return d<=sol.o.reach&&Math.abs(end-q.at-d/sol.o.speed)<1e-7
  })
  if(!s)continue
  let [x,y]=map(s),[X,Y]=map(p),u=t-end
  let key=i===12||s===sources.find(b=>b.x===sol.list[12]?.x&&b.y===sol.list[12]?.y)
  const tone=key?'#78f6ff':'#ffe59b'
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.32+.44*exp(-3*u)
  let bend=(Y-y)*.085
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+X)/2+bend,(Y+y)/2-19,X,Y)
  c.strokeStyle=tone+'38';c.lineWidth=4;c.stroke()
  c.strokeStyle=tone;c.lineWidth=1.35;c.stroke()
  for(let j=0;j<9;j++){
   const a=(u*.68+j/9)%1
   dot(x+(X-x)*a+2*bend*(1-a)*a,y+(Y-y)*a-38*a*(1-a),j%3===0?2.4:.9,1.3,tone)
  }
  c.restore()
 }
}
function markersAt(which,t){
 sites.forEach((p,j)=>{
 const [x,y]=map(p),active=which===j
 c.save()
 if(!active){
  c.setLineDash([6,6]);c.lineDashOffset=-10*t
  dot(x,y,42,19,'#14192e78',0,'#ffe6bc99',1.35)
  c.setLineDash([])
  dot(x,y,18,18,'#121125dc',0,'#fff0d7ad',1)
  c.font='600 20px system-ui';c.textAlign='center';c.fillStyle='#ffe8c3';c.fillText('ABC'[j],x,y+7)
 }else{
  dot(x,y,64,28,null,0,'#9ffafa9a',1.5)
  dot(x,y,71+3*sin(4*t),33+sin(4*t),null,0,'#9bebff80',1.25)
 }
 c.restore()
 })
}
export function show(mode,t,opts={},markers=false,lines=true,view=null){
 stamp=view?.stamp??null
 const sol=view?.sol??outcome(t,mode,opts),reach=sol.o.reach,stone=sol.o.stones[0],id=1
 let art=padArt
 if(sol.which>=0){
  const [x,y]=map(sites[sol.which])
  art=padArt.concat({x,y,size:1.04,seed:9412})
 }
 const live=t-stone.at;pondSurface(sol,id>0&&live>=0&&(live<reach/input.speed+.9||sol.lit.some(u=>u!==null&&t-u<reach/input.speed+.9)),view?.pass)
 for(const a of sol.rings){
  const [x,y]=map(a),q=a.r/reach,w=a.r*90
  c.save();c.translate(x,y);c.scale(1,.5);c.globalCompositeOperation='lighter';c.globalAlpha=(.98-.61*q*q)*ease((1-q)*7)
  for(let i=0;i<3;i++){
   let rr=w-22*i;if(rr<2)continue
   let g=colors(c.createLinearGradient(-rr,0,rr,0),i?['#68dcef77','#6deaff21','#76ccef66']:['#60c2dea6','#90fff8af','#e4faff81','#66e6ffab'])
   dot(0,0,rr,rr,null,0,i?'#0b3c500f':'#358fff29',i?7:10)
   dot(0,0,rr,rr,null,0,g,i?1.75:2.5)
  }
  c.restore()
 }
 if(id&&t>=stone.at&&t-stone.at<.57){
  const u=(t-stone.at)/.57,[x,y]=map(stone)
  light(x,y,51,28,'#68f2ef',1-u)
  for(let i=0;i<21;i++){
   let a=i*2.399,b=sin(i*367),v=sin(pi*u)
   dot(x+cos(a)*(39+22*b)*u,y+sin(a)*31*u-(42+27*b)*v,1.6*(1-u),3.1*(1-u),'#ceffff',a)
  }
 }
 if(lines)drawTrail(sol,t)
 let ages=sol.lit.map(v=>v===null?-1:t-v)
 let budget=surfaceBudget(ages.map((u,i)=>{let f=art[i].size*(1+(u>=0?1+exp(-u):0));return [3*f,1.17*f,0]}),18)
 let j=0
 for(let v of art){
  let age=ages[j],p=sol.list[j],lift=sol.rise(p.x,p.y)
  c.save();c.translate(v.x,v.y-96*lift);c.rotate(.36*lift)
  lotus(0,0,v.size,ease(age/.42),age,budget.modes[j],v.seed,j===12);c.restore();j++
 }
 seed=66336
 for(let i=0;i<66;i++){
  let x=r()*W,y=L-29+r()*484,u=.27+.23*sin(3*t+r()*tau)
  x+=8*sin(t*1.1+i);y+=9*sin(t*.75+i)
  light(x,y,14,14,'#ffaf40',u*.8);dot(x,y,.3+u*2,.5+u*2,'#fff199ce')
 }
 c.drawImage(pin,0,0)

 if(markers)markersAt(sol.which,t)
 stamp=null
 return {count:sol.count,which:sol.which,lit:sol.lit}
}
