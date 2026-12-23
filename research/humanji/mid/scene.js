function scene(g,bg,a,b,p,t){
const w=a.w,N=b.w,mix=(x,y)=>x+(y-x)*p,lerp=k=>mix(w[k],N[k])
g.drawImage(bg,0,0,1984,793)
const dark='#13192b',honey='#ffcc78',cream='#f3deae',steel='#748599'
function path(d,f,l=dark,width=3){let q=new Path2D(d);if(f){g.fillStyle=f;g.fill(q)}if(l){g.strokeStyle=l;g.lineWidth=width;g.stroke(q)}}
function line(d,l,w){path(d,null,l,w)}
function oval(x,y,u,v,f,l=null,w=2){g.beginPath();g.ellipse(x,y,u,v,0,0,7);g.fillStyle=f;g.fill();if(l){g.strokeStyle=l;g.lineWidth=w;g.stroke()}}
function glow(x,y,r,c){let z=g.createRadialGradient(x,y,0,x,y,r);z.addColorStop(0,c);z.addColorStop(1,'#ffcb5600');oval(x,y,r,r,z)}
function at(x,y,fn,rot=0,k=1){g.save();g.translate(x,y);g.rotate(rot);g.scale(k,1);fn();g.restore()}
function limb(x,y,u,v,c,w){g.lineCap='round';let d='M'+x+' '+y+' L'+u+' '+v;line(d,dark,w+5);line(d,c,w)}
g.lineJoin='round'
let door=lerp('x')>-1,open=mix(+(w.x>=0),+(N.x>=0))
if(door){g.save();g.globalAlpha=open
path('M275 298H393V614H275Z','#efab5e','#392e39',6)
path('M279 302H389V473H279Z','#ffd78e',null)
path('M272 300L303 328V601L272 617Z','#24343f')
path('M276 615L394 615L710 763L201 749Z','#ffb24138',null)
glow(355,513,290,'#ffb14f82');g.restore()}
for(let j=0;j<9;j++){let x=1350+j*64+12*Math.sin(t/1600+j),y=470+105*Math.sin(j*11+t/3300);glow(x,y,10,'#ffdf4960');oval(x,y,1.8,1.8,'#faffae')}
let tug=a.r.id==='test'||a.r.id==='pull',xbin=1010
if(door)person()
at(xbin,691,()=>{
 oval(10,1,148,17,'#151b338a')
 for(let x of [-57,55]){oval(x,-17,23,22,dark);oval(x,-17,12,12,'#576275');oval(x,-17,5,5,dark)}
 path('M-88 -172H87L70 -19L57 -12H-60L-72 -24Z','#21514e',dark,5)
 path('M-85 -163H48L35 -23H-65Z','#326760',null)
 path('M50 -145L74 -152L60 -32H38Z','#193d42',null)
 path('M-81 -154L-66 -142L-59 -30L-71 -41Z','#789076',null)
 for(let x of [-43,-29,14,28])line('M'+x+' -142l2 95','#234f49',4)
 path('M-93 -174H94V-154H-93Z','#15393d')
 at(0,tug?Math.sin(p*19)*3:0,()=>{
 path('M-99 -167L-94 -190L-69 -201H69L97 -189L101 -167Z','#315c58',dark,5)
 path('M-92 -189L-69 -200H67L91 -189Z','#779780',null)
 line('M-92 -187H45L88 -188','#9ab6a0',4)
 path('M52 -194H87L83 -141H58Z','#132634')
 path('M56 -192H82L79 -168H56Z','#cab47b')
 oval(68,-179,4,5,dark)
 })
 if(w.food&&!(a.h.id==="clean"&&p>.53)){path('M87 -173L112 -166L108 -143L115 -130L92 -138L84 -151Z','#efe1ad','#754a2c',2)
 path('M93 -160L112 -165L105 -147L109 -138L91 -145Z','#e88b4b',null)}
 path('M-11 -65Q-40 -102 10 -115Q22 -75 -11 -65Z','#b2c299',null);line('M-20 -57L2 -101','#285952',3)
 if(tug||w.noise){line('M80 -207l13 -25M100 -200l22 -15M58 -215l-2 -19','#ffd78a',5);glow(89,-180,64,'#ffbe4540')}
 if(w.track)line('M94 -4l16 2M143 -2l7 2M146 4l7 2','#21213888',4)
})
function person(){
 let moving=w.x!==N.x,dir=a.h.id==='return'?-1:1,reach=a.h.id==='clean'?Math.sin(p*Math.PI):0
 let x=334+Math.max(0,lerp('x'))*136,y=625+Math.max(0,lerp('x'))*13
 let step=moving?Math.sin((w.t+p)*Math.PI*2)*38:8,bob=moving?Math.abs(step)*.14:Math.sin(t*.002)*1.4
 g.save();g.globalAlpha=open
 at(x,y,()=>{
 oval(2,2,83,10,'#1a203778')
 for(let k of [-1,1]){
 let c=k===1?'#36476b':'#202f49',u=k*(step+10),v=-10-(moving?Math.max(0,k*Math.cos(p*6.28))*13:0)
 limb(k*12,-146+bob,u*.5+9,-84,c,35);limb(u*.5+9,-84,u,v-6,c,30)
 path('M'+(u-17)+' '+(v-4)+'q17 -5 30 -1l18 7q9 8 -3 9h-45Z','#c4a370');line('M'+(u-15)+' '+(v+10)+'h44',cream,4)
 }
 at(0,bob,()=>{
 let coat='#bd5934',lit='#f2924c',skin='#cf8256'
 limb(12,-222,27,-168,'#8c3b30',23)
 path('M-29 -135Q-47 -167 -33 -232Q-25 -258 13 -248L38 -197L33 -142Q14 -132 -29 -135Z',coat)
 path('M-33 -216Q-34 -251 -11 -249L23 -241L36 -202L31 -172L18 -191L-19 -169Z',lit,null)
 path('M-33 -147L35 -151L35 -137L-30 -132Z','#873f39')
 line('M-27 -165L-3 -159L-15 -167M11 -202l17 8','#a74d2e',3)
 at(-2,-253,()=>{
 path('M-14 -24L16 -20L17 12L-16 10Z',skin)
 path('M-25 -54Q10 -80 30 -48L30 -34L37 -24L30 -21L26 -5Q5 2 -18 -16Z','#e7a370')
 path('M-30 -12Q-55 -64 -11 -76Q17 -83 34 -54L13 -56L23 -50L-2 -49L-6 -26L-17 -29L-18 -9Z','#2b2030')
 oval(-30,-65,20,19,'#392735',dark,3);line('M-44 -63Q-40 -78 -28 -78M-26 -54Q-8 -75 17 -63','#94614d',4)
 oval(-10,-26,7,9,skin)
 line('M13 -39l12 -2M20 -31h5M20 -14h8',dark,3);oval(23,-30,2,3,dark)
 },.08+.23*reach)
 path('M-33 -244Q-28 -266 20 -248L27 -234L-19 -226Z','#d56b35')
 let handX=24+57*reach,handY=-111-55*reach
 limb(-16,-217,-13+70*reach,-164,coat,29);limb(-13+70*reach,-164,handX,handY,lit,23)
 oval(handX+3,handY+5,10,13,skin,dark)
 if(w.carry)path('M'+handX+' '+handY+'l19 15l-8 14l-19 -10Z','#eac989')
 },.085*reach)
 },0,dir)
 g.restore()}
function raccoon(){
 let pos=lerp('r'),move=N.r!==w.r,away=move&&N.r>w.r
 let x=1178+130*(pos-6),y=694-(pos-6)*6
 let up=+(w.r===6&&['test','probe','pull'].includes(a.r.id)),up2=+(N.r===6&&['test','probe','pull'].includes(b.r.id))
 let rise=mix(up,up2),swing=move?Math.sin(4*Math.PI*p)*15:0
 at(x,y,()=>{
 oval(14,2,118,10,'#15173385')
 at(31,-35,()=>{
 path('M-10 -25C49 -66 88 -6 164 -25Q192 -28 166 -5Q96 39 14 9Z','#8892a1')
 for(let [x,y] of [[27,-33],[67,-25],[106,-19]])path('M'+x+' '+y+'q19 2 22 5l6 46l-22 -3Z','#303448',null)
 path('M141 -21Q196 -36 166 -5L151 3Z',dark)
 },-.08+Math.sin(t/501)*.09-rise*.38)
 for(let j of [-1,1])limb(24+j*10,-36,13+j*(17+swing),-5,'#23273a',12)
 at(22-15*rise,-34-23*rise,()=>{
 path('M49 0C64 -62 -12 -78 -64 -38Q-99 -17 -80 12C-60 32 37 39 49 0Z','#697488')
 path('M-74 -28Q-26 -71 19 -48L-14 -50L-45 -31L-36 -42Z','#b4b3ae',null)
 path('M-79 4Q-18 21 44 -11Q52 35 -24 31L-58 23Z','#43485e',null)
 },rise*1.12)
 let u=-49+22*rise,v=-34-rise*83
 for(let j of [-1,1]){
 let px=-47+j*(13+swing)-22*rise,py=-6-rise*(145+j*6+15*(a.r.id==='test'?1:0))
 limb(u+5,v,px,py,'#292c41',11);oval(px-3,py,10,6,dark)}
 at(-73+35*rise,-47-87*rise+Math.sin(t/200)*2,()=>{
 path('M-27 -19Q-38 -46 -15 -35L-3 -23Q13 -47 25 -35L23 -12Q41 -4 37 14L42 19L25 19Q4 32 -16 21L-44 10Z','#999da6')
 path('M-33 -14L-13 -22L9 -16L28 -22L31 -8L12 -6L-10 6L-37 -4Z','#ede1cb',null)
 path('M-39 2L-24 -9L-7 -12L9 -6L30 -11L25 4L4 15L-16 10Z','#1c2334',null)
 path('M-16 5L-42 3L-42 12L-23 18L-12 14Z','#ddd6bc',null)
 path('M2 -23Q23 -55 26 -18Z','#d0c3af');path('M9 -22Q21 -41 22 -21Z',dark,null)
 oval(-43,7,6,5,dark);oval(-17,-1,6,6,'#080e19');oval(-19,-3,2.5,2.5,'#fff4c8')
 if(w.reward)oval(-44,15,10,5,'#ffaf64')
 },-.32*rise+(a.r.id==='follow'? .22:0))
 },0,away?-1:1)}
 if(!w.gone&&a.r.id!=='absent')raccoon()
}
