const $=s=>document.querySelector(s), c=$('#view'),g=c.getContext('2d')
const names=['Scene','Stage','Cast','Rules','Play']
let step,night,high,friend,fast,x,joined,bridged,lit,boat,t,start,goal,message,held=0
function rewind(){x=84;goal=x;joined=bridged=lit=false;boat=42;start=null;message='';held=0}
function reset(){step=0;night=high=friend=true;fast=false;rewind();ui()}
function go(i){step=i;goal=x;held=0;message='';ui()}
function needs(){return high&&!bridged}
function action(){
 if(lit)return 'Beacon lit'
 if(needs()&&friend&&!joined&&Math.abs(x-158)<21)return 'Ask Ren to help'
 if(needs()&&x>=212)return joined?'Lower bridge together':'Check winch'
 if(x>=422)return 'Light beacon'
 return 'Walk to next stop'
}
function interact(){
 if(step!==4||lit)return;goal=x
 message=''
 if(needs()&&friend&&!joined&&Math.abs(x-158)<21){joined=true;message='Ren joins Iva at the winch.'}
 else if(needs()&&x>=212){
 if(joined){bridged=true;goal=x}
 else message=friend?'Two handles. Walk left to Ren and ask for help.':'Iva needs a second pair of hands. Add Ren in Cast or lower the tide in Stage.'
 }else if(x>=422){lit=true;start=t;goal=x}
 else goal=needs()?(friend&&!joined&&x<137?158:231):439
 ui()
}
function ui(){
 let a=[
 ['Choose the light','The lighthouse marks the way home. Set the mood on the water.', 'Sunset','Blue hour',night],
 ['Give the crossing a shape',high?'The tide covers the causeway. A hinged bridge can span the gap.':'The tide exposes a stone path. You can cross on foot.', 'High tide','Low tide',high],
 ['Who is on the pier?',friend?'Iva carries the flame. Ren can take the second winch handle.':'Iva can walk and light the beacon alone. She can only hold one handle.', 'Iva + Ren','Iva alone',friend],
 ['What brings the ferry in?',(high?'The bridge needs two people. ':'The causeway is open. ')+(high&&!friend?'No one can take the second handle. Try it or revise the cast.':'Light the beacon to guide the ferry. Choose how quickly it responds.'),'Slow approach','Swift approach',!fast],
 [lit?(boat>=376?'The ferry is home':'The ferry sees your light'):needs()?'Get across the inlet':'Reach the lighthouse',message||(lit?'The beacon guides the boat to the landing.':needs()?(joined?'Take Ren to the winch at the gap.':friend?'Walk to Ren in the red coat and ask for help.':'Try the winch or revise the cast.'):'Walk right to the lighthouse and light the beacon.')]
 ][step]
 $('#title').textContent=a[0];$('#desc').textContent=a[1]
 $('#count').textContent=(step+1)+' / 5'
 $('#go').textContent=step===4?'↺ Replay':step===3?'▶ Play':'Next · '+names[step+1]+' →'
 $('#keys').hidden=step!==4
 $('nav').innerHTML=names.map((n,i)=>'<button class="'+(i<=step?'done ':'')+(i===step?'here':'')+'" '+(i===step?'aria-current="step"':'')+'><span>0'+(i+1)+'</span> '+n+'</button>').join('')
 $('nav').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>go(i))
 $('#options').replaceChildren()
 if(step<4)for(let i=0;i<2;i++){let b=document.createElement('button');b.textContent=a[2+i];b.setAttribute('aria-pressed',!!i!==a[4]);b.onclick=()=>{
 if(!!i!==a[4])return
 if(step===0)night=!night
 if(step===1){high=!high;rewind()}
 if(step===2){friend=!friend;rewind()}
 if(step===3)fast=!fast
 ui()};$('#options').append(b)}
 $('#hint').textContent=step===4?'← → move · Space to interact · Tap to walk':'Select any step to revisit it.'
 $('#status').textContent=step===4?'Iva'+(joined?' + Ren':'')+'  /  '+(lit?'Light on':needs()?'Bridge up':'Path open'):step===1||step===2?'Changing the route or cast restarts the crossing.':'One harbour · Five views'
}
$('#go').onclick=()=>{if(step===4)rewind();go(Math.min(4,step+1))}
$('#reset').onclick=reset;$('#use').onclick=interact
function move(d){held=d;goal=x;message='';ui()}
for(let [id,d] of [['left',-1],['right',1]])$('#'+id).onpointerdown=e=>{e.preventDefault();move(d)}
onpointerup=onpointercancel=onblur=()=>held=0
onkeydown=e=>{if(step!==4)return;if(['ArrowLeft','ArrowRight','Space'].includes(e.code)){e.preventDefault();if(!e.repeat)e.code==='Space'?interact():move(e.code==='ArrowLeft'?-1:1)}}
onkeyup=e=>{if(e.code.startsWith('Arrow'))held=0}
c.onclick=e=>{if(step===4){goal=(e.clientX-c.getBoundingClientRect().left)*560/c.clientWidth;message='';ui()}}
let seed=1,rand=()=>((seed=seed*16807%2147483647)/2147483647)
function r(x,y,w,h,k){g.fillStyle=k;g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
function poly(k,...pts){g.fillStyle=k;g.beginPath();for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fill()}
function circle(x,y,s,k){for(let i=-s;i<=s;i++){let w=Math.sqrt(s*s-i*i);r(x-w,y+i,w*2,1,k)}}
function text(s,x,y){g.font='bold 7px monospace';g.textAlign='center';let w=g.measureText(s).width;r(x-w/2-4,y-8,w+8,11,'#101b2c');g.fillStyle='#ffe5bc';g.fillText(s,x,y)}
const ink='#142136',wood='#543749',gold='#ffd189'
function person(x,y,col,name,moving){
 let z=moving?Math.round(2*Math.sin(t*16)):0
 r(x-4-z,y-6,3,6,ink);r(x+1+z,y-6,3,6,ink)
 r(x-5,y-15,10,10,ink);r(x-4,y-14,8,8,col);r(x-4,y-14,2,8,gold)
 r(x-3,y-21,7,7,ink);r(x,y-19,4,4,'#ffbb83');r(x-4,y-22,7,3,col);r(x-5,y-20,10,2,ink)
 if(name==='Iva'){r(x+4,y-12,4,2,wood);r(x+6,y-11,3,5,'#fff496')}
 if(step===2||step===4&&!joined&&!lit)text(name,x,y-27)
}
let prev=0
function frame(ms){
 t=ms/1000;let dt=Math.min(.05,t-prev);prev=t;seed=118
 let old=x
 if(step===4&&!lit){
 x+=held?held*dt*80:Math.sign(goal-x)*Math.min(Math.abs(goal-x),dt*80)
 x=Math.max(55,Math.min(needs()?235:452,x));if(held||needs()&&x===235)goal=x
 }
 if(lit&&step===4&&boat<376){boat=Math.min(376,boat+dt*(fast?115:61));if(boat===376)ui()}
 $('#use').textContent=action()
 let sky=g.createLinearGradient(0,0,0,135)
 ;(night?['#41406e','#b06087','#ff9a69','#ffdb89']:['#102043','#26417a','#667bb4','#f89492']).forEach((k,i)=>sky.addColorStop(i/3,k))
 r(0,0,560,216,sky)
 for(let j=0;j<90;j++)r(rand()*560,rand()*57,1,1,'#ffe7c299')
 circle(311,81,36,'#fff59c20');circle(311,81,27,night?'#fff0a6':'#fff2d9')
 for(let j=0;j<24;j++){
 let a=rand()*620-40,b=rand()*92
 for(let i=0;i<9;i++)r(a+rand()*46,b+rand()*6,rand()*49,1+rand()*2,night?'#ffb47c66':'#b899ce44')}
 for(let j=0;j<3;j++)for(let i=0;i<560;i++){
 let h=110+9*j+Math.sin(i/41+j*2)*14+Math.sin(i/16+j)*5+Math.sin(i/5)*1.7+rand()*2
 r(i,h,1,55,['#aa627c','#724f72','#413e60'][j])}
 for(let i=0;i<34;i++){
 let a=rand()*215,b=96+rand()*27;r(a,b,13,40,'#393855');poly('#302f51',a-2,b,a+6,b-6,a+15,b)
 for(let j=0;j<3;j++)r(a+rand()*10,b+rand()*12,2,2,gold)}
 let sea=g.createLinearGradient(0,130,0,216);sea.addColorStop(0,night?'#d97a75':'#6976ac');sea.addColorStop(.55,'#345271');sea.addColorStop(1,'#102038');r(0,130,560,86,sea)
 for(let i=0;i<740;i++){let a=rand()*560,b=130+rand()*86;r(a+Math.sin(t*2+i)*3,b,rand()*16,1,Math.abs(a-305)<rand()*(b-82)*.44?'#ffce81bc':rand()<.5?'#ffd79648':'#16234266')}
 for(let i=0;i<6;i++){let a=136+i*12,b=48+Math.sin(i)*6+Math.sin(t+i);poly(ink,a-5,b-2,a,b,a+4,b-3,a,b+2)}
 for(let a of [0,490])for(let i=0;i<16;i++){let q=a+rand()*65,h=rand()*50+18;for(let j=0;j<4;j++)poly('#202a41',q-5-j*2,147-h+j*11,q,125-h+j*11,q+5+j*2,147-h+j*11);r(q-2,134-h,4,h+20,ink)}
 poly(ink,355,183,386,143,475,127,560,108,560,216,452,216,432,197)
 for(let i=0;i<45;i++){let a=404+rand()*166,b=140+rand()*53;poly('#2c3850',a-14,b+9,a,b-6,a+14,b+9)}
 let on=lit&&step===4
 if(on)poly('#ffefaa66',445,56,0,23,0,127)
 poly('#392d46',415,144,432,62,456,62,471,144)
 poly('#ffe2af',418,144,433,62,449,62,451,144)
 poly('#cd5144',425,108,429,88,461,88,465,108)
 poly('#81394a',450,108,449,88,461,88,465,108)
 r(424,61,41,5,ink);r(430,46,28,16,ink);r(433,49,22,11,on?'#fff8ad':'#825064')
 for(let i=0;i<2;i++)r(438+i*10,48,2,13,ink)
 poly(ink,424,47,444,34,464,47);r(443,24,2,13,ink);poly('#ff7751',445,24,458,27,445,31)
 r(435,72,4,8,ink);r(432,115,6,9,ink);r(432,131,12,16,ink)
 if(on){circle(443,54,24,'#fff69833');circle(443,54,7,'#ffffcd')}
 let f=step===4?boat:42,y=190+Math.sin(t*2)
 poly(ink,f-23,y-7,f+26,y-7,f+18,y,f-16,y);r(f-15,y-16,26,9,'#dd8958');r(f-18,y-17,33,2,ink);r(f-6,y-25,5,8,ink)
 for(let j=0;j<4;j++)r(f-13+j*6,y-14,4,4,'#ffe694')
 if(step>0){
 function deck(a,b){for(let i=a;i<b;i+=31){r(i,146,6,49,ink);r(i,150,2,37,'#83505a');poly(ink,i,175,i,167,i+22,147,i+29,147)}
 r(a,145,b-a,9,ink);r(a,144,b-a,3,'#ba725d');for(let i=a;i<b;i+=8)r(i,143,7,2,gold)}
 deck(0,245);deck(335,560)
 if(!high){for(let i=243;i<335;i+=12){r(i,144,13,17,'#403c55');r(i,144,11,4,'#bc8f80')}}
 else{g.save();g.translate(245,145);if(!bridged||step!==4)g.rotate(-.87);r(0,0,91,7,wood);for(let i=0;i<90;i+=6)r(i,0,5,4,'#e59156');g.restore()
 r(225,130,6,15,ink);circle(228,131,7,ink);circle(228,131,4,gold);r(218,130,20,2,wood)}
 if(step>=2){let a=step===4?x:84
 if(friend)person(joined&&step===4?a-16:158,144,'#e34c40','Ren',old!==x&&joined)
 person(a,144,'#3ec6bf','Iva',old!==x)}
 if(step===3||step===4&&!lit){if(high&&(!bridged||step===3))text('2 hands',225,110);text('Beacon',397,96)}
 }
 requestAnimationFrame(frame)
}
reset();requestAnimationFrame(frame)
