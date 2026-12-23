const ink='#24283a',dark='#35394a',blue='#20668c',teal='#377576',cream='#fff1cf',gold='#ffbd52',rust='#b84a33',skin='#db825a',light='#ffc48a',pi=Math.PI,sin=Math.sin,cos=Math.cos
function at(x,y,a=0,s=1,t=s){c.save();c.translate(x,y);c.rotate(a);c.scale(s,t)}
function end(){c.restore()}
function r(x,y,w,h,k,n=0){c.fillStyle=k;c.beginPath();if(n)c.roundRect(x,y,w,h,n);else c.rect(x,y,w,h);c.fill()}
function e(x,y,w,h,k){c.fillStyle=k;c.beginPath();c.ellipse(x,y,w,h,0,0,pi*2);c.fill()}
function p(k,...a){c.fillStyle=k;c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.closePath();c.fill()}
function l(k,w,...a){c.strokeStyle=k;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.stroke()}
function txt(s,x,y,z,k=ink,al='center',font='sans-serif'){c.fillStyle=k;c.textAlign=al;c.font='bold '+z+'px '+font;c.fillText(s,x,y)}
function grad(x,y,h,a,b){let g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function ring(x,y,a=0,s=1){at(x,y,a,s);e(0,0,17,17,ink);e(0,0,15,15,gold);e(0,0,12,12,dark);l(cream,2,-12,-7,-6,-13,1,-14)
for(let i=0;i<5;i++){at(0,11,(i-2)*.28);let k=[gold,'#b4cbcd','#db8a40',cream,'#e7a349'][i],h=34+i%3*6;r(-5,2,12,h,ink);r(-3,2,7,h,k);r(0,h-8,11,5,k);r(0,h,8,5,k);e(0,6,8,8,k);e(0,5,3,3,dark);end()}end()}
function head(m=0,blink=false){e(-10,-6,32,35,ink);e(-38,-14,17,19,ink);e(-43,-17,8,12,dark);p(skin,-9,3,10,7,10,36,-11,39);p('#964533',-4,18,10,16,10,31)
p(light,-19,-21,11,-28,24,-14,24,-3,30,5,25,6,23,17,16,23,2,22,-15,11)
p(skin,-20,-15,0,-17,-6,3,1,19,-16,12);e(-11,4,6,7,light);e(-12,5,3,4,skin)
p(ink,-27,-14,-10,-34,14,-30,26,-15,7,-20,-6,-6,-9,0,-15,-4)
p('#cabfaf',-23,-23,-10,-18,-5,-9,-14,-16,-27,-18);l('#eed7b0',1.6,-27,-22,-17,-20,-11,-16)
l(ink,2.1,10,-9-m*3,17,-10,20,-9);l(ink,1.5,12,-3,19,-3);if(!blink){e(17,-1,2,3,ink);e(18,-2,0.7,.8,cream)}
l('#853c32',1.55,22,12,18,13,13,12-3*m);e(-10,10,2,2,gold)}
function iva(x,y,s,dir,phase,walk,keys,m,catching,t=0){
at(x,y,0,s*dir,s);let q=sin(phase)*walk,b=-Math.abs(q)*6+sin(t*2)*1.3
for(let j of [-1,1]){
let a=q*j*37+j*10,h=Math.max(0,-cos(phase)*j)*walk*17,k=j===1?ink:'#404157'
let knee=a*.4+h+6
l(k,32,j*8,-137+b,knee,-73,a,-16-h);p(k,j*8-20,-131+b,knee-15,-66,a-16,-12-h,a+17,-12-h,knee+17,-71,j*8+20,-131+b)
r(a-16,-17-h,43,15,ink,7);r(a-17,-6-h,46,5,'#eed2b0',2);l('#a76958',2,a+10,-14-h,a+15,-10-h)}
at(0,b);l('#923725',21,8,-191,8-q*27,-144,9-q*37,-111)
p(ink,-35,-145,27,-146,30,-110,-33,-110)
p(rust,-30,-205,0,-217,22,-203,32,-174,25,-153,35,-140,-34,-136,-27,-168)
p('#e4663e',0,-215,21,-205,32,-174,25,-154,30,-147,8,-144,14,-181);l('#7e332b',3,-26,-146,7,-154)
l('#97624b',6,-31,-136,27,-140)
at(0,-239,m*.11);head(m,t%4.5>4.34);end()
if(keys)ring(14,-136,catching?0:-.54*q+.12*sin(t*5),.61)
let ax=catching?15:-11+q*36,ay=catching?-124:-102
l(skin,17,-24,-162,ax,ay);l('#a84130',28,-21,-192,-23+q*14,-155);l('#f0794b',7,-35+q*14,-155,-13+q*14,-151)
e(ax,ay,10,13,light);l(skin,3,ax+5,ay-4,ax+9,ay+2)
end();end()}
function swimmer(x,y,d=1,s=1){at(x,y,0,s*d,s);e(0,6,33,9,'#223a5230');l(ink,10,-24,2,-10,-1,6,1,26,0);l(blue,8,-24,1,-10,-2,6,0,26,-1);l(blue,5,-8,0,-2,-11,10,-5);e(12,-7,6,6,ink);e(12,-8,5,5,'#2989bf');l(cream,1,13,-8,17,-8);l('#76b9d7',2,-20,0,-10,-2,-2,0);end()}
function windowArt(){
r(219,0,325,293,ink);r(227,0,309,275,grad(0,0,275,'#ef8776','#ffd781'));e(424,112,52,52,'#fff2bc')
for(let i=0;i<18;i++){let h=35+sin(i*34)*18+i%3*38;r(227+i*17,275-h,20,h,'#c06a62');r(228+i*17,281-h,3,6,gold)}
for(let i=0;i<9;i++){let h=28+i%3*9;r(227+i*34,275-h,36,h,'#714e5b')}
for(let i of [241,327,454,523])r(i,0,8,280,'#634456')
r(222,65,317,7,'#624052');r(215,275,330,12,cream)
for(let i=0;i<7;i++){at(268,239,i*.52-1.6);e(0,-26,9,34,i%2?teal:'#285158');end()}
p(rust,243,231,293,231,284,275,253,275);r(240,229,56,9,'#eb8350')}
function bag(x,y,s=1){at(x,y,0,s);l(ink,9,-49,10,-29,-37,0,-99,40,-12,50,12);r(-62,-11,125,82,'#154e65',23);r(-55,13,109,47,blue,13);l('#7bb0be',3,-44,23,41,23)
p(cream,4,-23,42,-20,54,46,19,50);l(rust,4,20,38,51,34)
l(ink,4,-50,3,-14,-19,1,12)
for(let i of [-37,-8]){e(i,11,16,13,ink);e(i,11,13,9,'#70c6db');l(cream,2,i-8,12,i-1,6)}end()}
function room(s,t){
r(0,0,1000,600,'#a76058');r(0,455,1000,145,grad(0,455,145,'#bd7858','#693f48'))
for(let i=0;i<22;i++)l('#68384970',2,i*54-60,455,i*81-320,600)
for(let y of [478,510,553])r(0,y,1000,2,'#522f4160')
p('#ffc67590',232,455,530,455,865,600,528,600)
for(let x of [275,365,460])p('#70364763',x,455,x+9,455,x+338,600,x+310,600)
r(0,0,215,456,'#463946');r(14,35,181,421,ink);r(22,43,165,413,teal);r(31,53,148,392,'#335462')
for(let y of [68,265])r(43,y,122,150,'#2b4558',3)
e(165,289,9,9,gold);bag(98,216,.84)
windowArt()
r(203,290,543,165,'#423343');r(203,289,543,155,'#975148')
for(let i=0;i<3;i++){r(208+i*107,300,102,136,'#c17451');r(239+i*107,310,40,6,ink,2)}
r(199,282,550,13,ink);r(198,279,551,8,'#ffcb83')
r(550,0,213,152,'#663e44');for(let i of [557,653]){r(i,0,91,145,'#b56447');r(i+39,119,12,9,gold,4)}
r(535,151,217,127,'#dda06c');for(let i=0;i<8;i++){r(535+i*32,151,1,128,'#ab6955');r(535,151+i*32,213,1,'#ab6955')}
r(540,289,193,159,dark);r(550,322,173,114,'#19263a',5);r(553,327,167,10,'#b98668')
for(let i=0;i<5;i++){e(565+i*31,305,8,8,ink);r(565+i*31,298,2,5,cream)}
c.save();c.beginPath();c.rect(553,340,165,92);c.clip();c.globalAlpha=.45;iva(630+(s.x-625)*.54,500,.58,-s.dir,s.phase,s.walk,s.keys,s.m,s.hold,t);c.restore()
p('#ffdbad22',550,342,600,342,670,430,612,430)
r(592,223,90,48,rust,19);r(604,214,64,9,ink,4);r(630,207,15,10,ink,5);r(576,230,121,6,ink)
r(748,17,239,439,ink,24);r(755,21,227,424,'#cfb59a',20);r(756,22,211,193,'#ffe9c0',18);r(756,220,211,218,'#ebd7b6',13);r(766,90,7,80,dark,4);r(766,235,7,80,dark,4)
at(790,69,-.04,.235);calendar(s,true);end()
p('#f9a45c35',226,279,531,279,988,445,565,445)
e(391,473,184,22,'#2c1e3544')
for(let x of [256,492])r(x,345,17,139,ink)
r(229,337,302,25,'#693f3b',6);r(222,327,312,15,'#e29757',5)
r(290,245,174,81,'#733f38');p('#ce8858',290,245,270,215,436,215,464,245);r(303,261,112,46,cream);r(319,253,113,48,gold)
if(!s.keys)ring(390,268,.7,.6)
r(288,291,179,40,'#bb7046');r(283,287,189,9,'#efa967')
txt('NORTH RINK',377,316,12,ink)
e(s.x,527,85,13,'#201c3466')
iva(s.x,521,1,s.dir,s.phase,s.walk,s.keys,s.m,s.hold,t)
}
function crest(x,y,s=1){at(x,y,0,s);p(ink,-20,-20,20,-20,20,4,0,22,-20,4);p(gold,-15,0,-6,-12,0,-5,6,-14,16,0);l(cream,2,-10,4,10,4);end()}
function strip(x,y){r(x+5,y+6,560,64,'#36243747',4);r(x,y,560,64,cream,4);for(let i=0;i<7;i++){r(x+i*80,y,1,64,'#b68b5a');if(i===5){r(x+400,y,80,64,gold);crest(x+440,y+23,.71);txt('06–14',x+440,y+55,15)}else txt(['12–20','12–20','08–16','—','12–20','','—'][i],x+40+i*80,y+40,17)}}
function calendar(s,tiny=false){
if(!tiny){r(0,0,1000,600,grad(0,0,600,'#ffefcf','#c6aba1'));r(956,0,44,600,'#816761');r(948,0,9,600,cream);r(23,0,9,600,'#ebd0ac')}
r(92,62,588,365,'#72575642',6);r(86,55,588,365,'#fff8de',5)
txt('SEPTEMBER',107,96,26,teal,'left','serif');txt('NORTH  /  09',645,94,14,teal,'right')
for(let i=0;i<7;i++){txt(['MON','TUE','WED','THU','FRI','SAT','SUN'][i],140+i*80,129,16,i===5?rust:ink);for(let j=0;j<4;j++){r(100+i*80,141+j*65,79,64,i===5?'#fbe2bc':'#efe8d4');txt(1+i+j*7,113+i*80,158+j*65,12,'#745b56')}}
if(s.post){at(100,141,0,1,.6);strip(0,0);end()}
else if(!tiny){txt('NORTH RINK     /     IVA     •     1 – 7 SEP',100,473,17,ink,'left');strip(100,486)}
for(let a of s.sw)swimmer(a.x,a.y,a.d)
}
function box(s){r(0,0,1000,600,'#82432e');r(34,36,932,528,'#ac6946');p('#703c32',34,36,966,36,854,110,123,110)
for(let i=0;i<2;i++){at(240+i*336,259,i?.05:-.095);r(-139,-158,285,340,'#3724387a',14);r(-145,-165,285,340,i?cream:'#c9c8b1',14);r(-145,-145,285,64,i?gold:'#6b9693');crest(-107,-112,.78);txt('NORTH RINK',16,-104,23)
r(-67,-66,134,124,'#689293')
at(0,0,0,1.6);r(-24,26,51,10,rust,4);head(.2);end()
txt('IVA',0,100,30);txt(i?'OPERATIONS SUPERVISOR':'BOOKINGS',0,138,i?17:22);end()}
if(!s.keys)ring(841,207,-.08,3.1)
else {r(747,190,150,64,ink,7);ring(820,238,.12,1.65)}
if(!s.post)strip(135,478)}
function reflection(s,t){r(0,0,1000,600,'#162434');for(let i=0;i<5;i++)r(121*i+90,0,114,600,'#203345')
at(497,0,0,1,1);iva(0,788,2.7,-s.dir,s.phase,s.walk,s.keys,s.m,s.hold,t);end()
p('#fff9da0c',0,0,224,0,659,600,451,600);r(0,563,1000,37,ink);r(0,567,1000,5,'#614753')}
function detail(s,t){
if(s.view==='box')box(s)
if(s.view==='fridge')calendar(s)
if(s.view==='oven')reflection(s,t)
if(s.view==='bag'){r(0,0,1000,600,'#2a4852');bag(391,315,3.3);at(719,351,.12);r(-141,-106,282,213,cream,12);r(-141,-106,282,48,blue);txt('PUBLIC SWIM',0,-73,23,cream);txt('SATURDAY',0,-5,27);txt('07:00',0,54,48,blue);end()}
e(954,46,28,28,ink);l(cream,3,944,36,964,56);l(cream,3,964,36,944,56)}
function init(){return {x:192,dest:192,dir:1,walk:0,phase:0,m:.65,keys:false,post:false,hold:false,view:'',sw:Array.from({length:4},(_,j)=>({x:540,y:179+j*65,d:1}))}}
