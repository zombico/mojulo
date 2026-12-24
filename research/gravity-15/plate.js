const earth={boatX:405,boatY:512,homeX:900,shoreY:375,reach:145,drop:48,houses:3,tower:155,escort:'none',birds:3,nets:1,ridge:120,moonX:670,moonY:160}
const art={zoom:1,aimX:600,aimY:360,sky:'#364667',horizon:'#f2aa76',sea:'#32536a',ink:'#132336',light:'#ffdf94',bloom:1,mist:.12,glint:1,moonGlow:1,texture:1,vignette:.22,grain:.06}
function draw(can,changes){
const p={...earth,...art,...changes},c=can.getContext('2d'),{sky,horizon,sea,ink,light,bloom,boatX:X,boatY:Y,homeX:H,shoreY:S,moonX:M,moonY:N}=p
let seed=914;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const rect=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)}
function path(f,...a){c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);if(typeof f==='number'){c.lineWidth=f;c.strokeStyle=ink;c.stroke()}else{c.fillStyle=f;c.fill()}}
function dot(x,y,r,f){c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function glow(x,y,r,a,f=light){if(!a)return;let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,f);g.addColorStop(1,f+'00');c.save();c.globalAlpha=Math.min(.94,a);dot(x,y,r,g);c.restore()}
function grad(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));rect(0,y,1200,h,g)}
function local(x,y,s,t,fn){c.save();c.translate(x,y);c.scale(s,t);fn();c.restore()}
const clamp=(v,w)=>Math.max(w,Math.min(v,2*(w===600/p.zoom?600:360)-w))
c.save();c.setTransform(can.width/1200,0,0,can.height/720,0,0)
c.translate(600,360);c.scale(p.zoom,p.zoom);c.translate(-clamp(p.aimX,600/p.zoom),-clamp(p.aimY,360/p.zoom))
grad(0,312,sky,horizon)
for(let i=0;i<160;i++)dot(rnd()*1200,rnd()*135,rnd()*1.25,light+'85')
glow(M,N,140,.24*p.moonGlow);c.globalAlpha=Math.min(1,.94*p.moonGlow);dot(M,N,30,light);c.globalAlpha=1
for(let i=0;i<120*p.texture;i++){
let x=rnd()*1250,y=55+rnd()*238,w=15+rnd()*235;path(i%3?sky+'29':light+'35',x-w,y,x,y-rnd()*6,x+w*.25,y+2,x-w*.5,y+1)}
seed=224
for(let j=0;j<3;j++){
let a=[0,312];for(let x=0;x<1220;x+=8)a.push(x,309-(.52+.24*Math.sin(x*.012+j*3)+.17*Math.sin(x*.029+j)+rnd()*.08)*p.ridge*(1-j*.28))
path([sky+'77',sky+'bc',ink+'ae'][j],...a,1220,315)}
grad(310,410,sea,horizon+'ff',sea,ink)
grad(310,410,sea+'81',sea+'e7',sea,ink)
for(let i=0;i<2400*p.texture;i++){let x=rnd()*1200,y=310+rnd()*410;rect(x,y,(y-220)*rnd()*.12,.4+rnd()*1.35,i%3?ink+'45':light+'45')}
function trail(x,y,len,width,a){seed=218;c.save();c.globalAlpha=Math.min(1,a*.4);for(let i=0;i<150;i++){const z=rnd(),w=width*(.15+z);rect(x+(rnd()-.68)*w,y+len*z,rnd()*w*.58,.4+rnd()*2,light)}c.restore()}
trail(M,311,350,93,p.moonGlow*p.glint*.52)
function lamp(x,y,r){glow(x,y,r*12,bloom*.45);glow(x,y,r*4,bloom*.55);dot(x,y,r,light)}
if(p.tower)local(p.tower,314,1,1,()=>{
 path(ink,-78,0,-40,-8,4,-12,65,-4,94,2,-75,4);path(ink,-12,-7,-7,-78,7,-78,12,-7);rect(-11,-79,22,4,ink);rect(-7,-90,14,12,ink);path(ink,-12,-90,0,-101,12,-90);lamp(0,-84,4);trail(0,5,80,30,p.glint)})
c.save();c.globalAlpha=p.mist;grad(0,391,horizon,horizon,horizon,horizon+'00');c.restore()
const side=H>600?1:-1,dir=X<H?-1:1,ex=H+dir*p.reach,ey=S+p.drop
function house(x,y,k){
local(x,y,k,k,()=>{
rect(-42,-54,84,54,ink);path(ink,-53,-52,-14,-83,26,-83,53,-52);rect(19,-83,9,25,ink)
rect(-41,-51,48,50,sky+'66');path(sky+'66',-41,-51,-14,-75,6,-51)
for(let i of [-33,-12,19]){rect(i,-41,11,15,light);rect(i+5,-41,1,15,ink);rect(i,-35,11,1,ink);glow(i+5,-34,32,bloom*.37)}
rect(-13,-21,14,21,ink);rect(-12,-20,8,19,light);glow(-8,-10,24,.3*bloom)
path(1,-54,-51,-14,-83,25,-83,53,-51)})}
for(let j=p.houses;j>0;j--)house(H+side*(41+j*52),S-20-j*6,.54+j%2*.16)
let bank=[H-side*105,S+5];seed=94
for(let i=0;i<=100;i++)bank.push(H+side*(-96+i*13),S-8-16*Math.sin(i*.18)-rnd()*18)
path(ink,...bank,H+side*1250,S+19,H,S+16)
house(H,S-9,1)
trail(H,S+15,170,60,p.glint)
for(let i=0;i<=8;i++){
const x=H+dir*p.reach*i/8,y=S+p.drop*i/8
rect(x-3,y-7,6,30,ink);rect(x-3,y+24,6,16,ink+'66')}
path(10,H,S,ex,ey);path(2,H,S-10,ex,ey-10)
function person(x,y,k,face){
local(x,y,k*face,k,()=>{path(ink,-7,-26,-5,-4,-10,0,1,0,2,-15,5,-1,12,0,8,-25)
path(ink,-11,-19,-8,-42,-2,-48,8,-43,12,-20);dot(1,-51,7,ink);rect(-9,-56,22,3,ink);path(ink,-6,-56,-4,-62,6,-62,9,-55);path(5,5,-41,13,-29,20,-34)})}
if(p.escort==='dog')local(ex,ey-5,dir,1,()=>{dot(6,-19,6,ink);path(ink,-12,-2,-14,-16,-24,-22,-13,-20,-7,-16,4,-16,5,-26,9,-15,7,0,3,0,1,-9,-7,-8,-8,0)})
if(['person','pair'].includes(p.escort))person(ex-dir*8,ey-4,.75,dir)
if(p.escort==='pair')person(ex-dir*26,ey-7,.54,dir)
rect(ex-2,ey-56,4,56,ink);lamp(ex,ey-55,4);trail(ex,ey+21,115,30,p.glint)
seed=92
for(let i=0;i<p.birds;i++){let x=X-155+260*rnd(),y=Y*.4-80*rnd(),k=4+rnd()*9;path(1.6,x-k,y-3,x,y+1,x+k,y-5)}
const z=.63+(Y-370)/300
local(X,Y,-dir*z,z,()=>{
for(let i=0;i<25;i++)rect(-139+rnd()*129,5+rnd()*16,25+rnd()*89,1.6,ink+'91')
path(ink+'77',-96,4,86,3,41,18,-74,12)
path(ink,-104,-31,-36,-23,64,-25,109,-38,83,-5,64,1,-80,0)
path(sky+'99',-95,-26,63,-21,97,-32,84,-20,-87,-17)
rect(-69,-60,4,34,ink);lamp(-67,-59,4)
for(let i=0;i<p.nets;i++){let x=-48+20*i;dot(x,-29,13,ink);for(let j=0;j<4;j++)rect(x-10+j*5,-37,1,12,horizon+'88')}
person(16,-25,1,1);path(3,21,-65,75,8);path(6,65,-3,81,14)
rect(-82,-2,158,1,light+'88')})
trail(X+dir*67*z,Y+8,62,16,p.glint)
c.restore()
let g=c.createRadialGradient(can.width/2,can.height/2,can.height*.23,can.width/2,can.height/2,can.width*.62)
g.addColorStop(0,ink+'00');g.addColorStop(1,ink);c.globalAlpha=p.vignette;rect(0,0,can.width,can.height,g);c.globalAlpha=1
seed=111;let im=c.getImageData(0,0,can.width,can.height),d=im.data
for(let i=0;i<d.length;i+=4){let n=(rnd()-.5)*p.grain*255;for(let j=0;j<3;j++)d[i+j]+=n}
c.putImageData(im,0,0)}
