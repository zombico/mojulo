let px=6,py=1.75,yaw=0,pitch=.137,bob=0,charge=0,time=0,keys={},stick=[0,0],touring=null,mapMode=1
let here=()=>rooms.findIndex(([a,b,c,d])=>px>=a&&px<=c&&py>=b&&py<=d)
function free(x,y){
 return (rooms.some(([a,b,c,d])=>x>a+.22&&x<c-.22&&y>b+.22&&y<d-.22)||doors.some(([a,b])=>abs(x-a)<.78&&abs(y-b)<.78))&&!solid.some(([a,b,c,d])=>x>a-.205&&x<c+.205&&y>b-.205&&y<d+.205)
}
function swap(t,force=false){
 if(touring||(!force&&theme===t))return
 let i=here();build(t)
 if(!free(px,py))outer:for(let d=.09;d<5;d+=.09)for(let j=0;j<36;j++){
 let x=px+d*cos(j*T/36),y=py+d*sin(j*T/36),[a,b,c,e]=rooms[i]
 if(x>a&&x<c&&y>b&&y<e&&free(x,y)){px=x;py=y;break outer}}
 hud()
}
names.forEach((n,i)=>{let b=document.createElement('button');b.textContent=n;b.onclick=()=>{swap(i);b.blur();$("info").close()};$('nav').appendChild(b)})
const near=()=>charge<3&&hypot(px-links[charge][0],py-links[charge][1])<2.32
function interact(){if(touring||!near())return;charge++;hud();if(charge==3)menu()}
function menu(){if(touring)return stopTour();keys={};stick=[0,0];$('heading').textContent=charge===3?'All three links online':'Aphelion Station';$('info').showModal()}
$('help').onclick=menu;$('resume').onclick=()=>$('info').close()
$('again').onclick=()=>{px=6;py=1.75;pitch=.137;yaw=bob=time=charge=0;$('info').close();hud()}
$('detail').onclick=()=>{lite=!lite;prune=lite;resize();$('detail').textContent='Detail · '+(lite?'Lite':'High')}
$('use').onclick=interact
function hud(){
 let i=here();if(i<0)return;syncControls()
 $('loc').textContent='0'+(i+1)+'　/　'+titles[theme].toUpperCase();$('title').textContent=areas[theme][i]
 $('count').textContent='THE CROSSING　·　'+charge+' / 3'
 let dst=[0,3,5][charge],goal=links[charge],q=dst===i?goal:doors[dst>i?i:i-1]
 if(charge<3){
 let a=atan2(q[0]-px,q[1]-py)-yaw;let arrow=cos(a)>.89?'↑':sin(a)>0?'→':'←'
 $('objective').textContent=arrow+'  '+(i==dst?'Link '+(charge+1):areas[theme][dst])+'  ·  '+Math.ceil(hypot(px-q[0],py-q[1]))+' m'+(i===dst?'':' to door')
 }else $('objective').textContent='All links online'
 $('use').hidden=!near();$('use').textContent='E　 Activate link '+(charge+1)
 let g=$('map').getContext('2d');$('map').hidden=!mapMode
 if(!mapMode)return
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,360,260);g.translate(12,249);g.scale(8,-8)
 rooms.forEach(([a,b,c,d],k)=>{g.fillStyle=k===i?'#ffffff42':'#91afcf20';g.fillRect(a,b,c-a,d-b);g.lineWidth=.18;g.strokeStyle='#92acbb';g.strokeRect(a,b,c-a,d-b)})
 g.fillStyle='#dbe7ed';for(let [x,y] of doors)g.fillRect(x-.68,y-.68,1.36,1.36)
 links.forEach(([x,y],j)=>{g.fillStyle=j===charge?'#ffd077':j<charge?'#41e6aa':'#688399';g.beginPath();g.arc(x,y,j===charge?1.12:.67,0,T);g.fill()})
 g.translate(px,py);g.rotate(-yaw);g.fillStyle='#78ffff';g.beginPath();g.moveTo(0,1.68);g.lineTo(-1,-.99);g.lineTo(1,-.99);g.fill()
}
function toggleMap(){mapMode=(mapMode+1)%3;$('map').style.width=mapMode===2?'min(65vw,520px,80vh)':'';hud()}
const looks=['Original','Relit','Sanded'],phases=['Sunrise','Transit','Eclipse']
function syncControls(){
 $('compare').hidden=theme!==4
 for(let [id,index] of [['looks',layer],['phases',layer?mode:-1]]){
 let nodes=$(id).children
 for(let j=0;j<nodes.length;j++){
 if(nodes[j].classList.contains('on')!==(j===index)){
 nodes[j].classList.toggle('on',j===index);nodes[j].setAttribute('aria-pressed',String(j===index))}
 }}
}
function changeLayer(i){
 if(touring||theme!==4||i===layer)return
 layer=i;swap(4,true)
}
function changeLight(i){
 if(touring||theme!==4)return
 mode=i;dirty=true;if(!layer)changeLayer(1);syncControls()
}
for(let [id,a,f] of [['looks',looks,changeLayer],['phases',phases,changeLight]]){
 a.forEach((s,i)=>{let b=document.createElement('button');b.textContent=s;b.onclick=()=>{f(i);b.blur()};$(id).append(b)})
}
function visit(u){
 let v=min(2,floor(u*3)),t=u*3-v
 if(layer!==2||theme!==4){layer=2;build(4)}
 if(mode!==v){mode=v;dirty=true}
 if(v==0){px=6-1.39*sin(PI*t);py=1.75+5.1*t;yaw=atan2(6-px,15.48-py);pitch=.137-.055*t}
 if(v==1){px=7.38-.5*t;py=3.94+t*.73;pitch=-.077+t*.078;yaw=.66-t*.34}
 if(v==2){px=6.93-.9*t;py=10-3.7*t;yaw=atan2(6-px,15.48-py);pitch=.031+.067*t}
 bob=0;$('tour').textContent=phases[v]+'　 /　 Return  ×'
}
function startTour(){
 if(touring)return
 touring={px,py,yaw,pitch,time,bob,theme,charge,layer,mode,hide:$('hud').hidden};keys={};stick=[0,0];$('hud').hidden=true;$('tour').hidden=false;charge=time=0;visit(0)
}
function stopTour(){
 if(!touring)return
 let t=touring;touring=null;({px,py,yaw,pitch,time,bob,charge,layer,mode}=t);build(t.theme);$('hud').hidden=t.hide;$('tour').hidden=true;hud()
}
$('watch').onclick=startTour;$('tour').onclick=stopTour
onkeydown=e=>{
 let k=e.code;if($('info').open||e.repeat)return
 if(touring){if(['Escape','KeyT','Space'].includes(k))stopTour();return}
 keys[k]=true
 if(/^Digit[1-5]$/.test(k))swap(+k[5]-1)
 if(k=='KeyB')changeLayer(layer===0?2:0)
 if(k=='KeyR')changeLayer(1)
 if(k=='KeyL')changeLight((mode+1)%3)
 if(k=='KeyM')toggleMap()
 if(k=='KeyH')$('hud').hidden=!$('hud').hidden
 if(k=='KeyE')interact()
 if(k=='KeyT')startTour()
 if(k=='Escape'||e.key=='?'){e.preventDefault();menu()}
}
onkeyup=e=>keys[e.code]=false;onblur=()=>{keys={};stick=[0,0]}
let look=null
$('c').onpointerdown=e=>{look=[e.clientX,e.clientY];$('c').setPointerCapture(e.pointerId)}
$('c').onpointermove=e=>{if(!look||touring)return;yaw-=(e.clientX-look[0])*.005;pitch=clamp(pitch+(e.clientY-look[1])*.004,-1.08,1.2);look=[e.clientX,e.clientY]}
$('c').onlostpointercapture=()=>look=null
function joy(e){let r=$('pad').getBoundingClientRect(),x=e.clientX-r.left-46,y=e.clientY-r.top-46,d=max(30,hypot(x,y));stick=[x/d,-y/d];$('nub').style.transform='translate('+x/d*30+'px,'+y/d*30+'px)'}
$('pad').onpointerdown=e=>{$('pad').setPointerCapture(e.pointerId);joy(e)}
$('pad').onpointermove=e=>{if(e.buttons)joy(e)}
$('pad').onlostpointercapture=()=>{stick=[0,0];$('nub').style.transform='none'}
function move(dt){
 let f=(+!!keys.KeyW||+!!keys.ArrowUp)-(+!!keys.KeyS||+!!keys.ArrowDown)+stick[1],s=+!!keys.KeyD-+!!keys.KeyA+stick[0]
 yaw+=(+!!keys.ArrowRight-+!!keys.ArrowLeft)*dt*1.84
 let v=dt*(keys.ShiftLeft?6:3.2)/max(1,hypot(f,s)),x=px+v*(sin(yaw)*f+cos(yaw)*s),y=py+v*(cos(yaw)*f-sin(yaw)*s)
 if(free(x,py))px=x;if(free(px,y))py=y
 bob+=(((f||s)?.038*sin(time*10):0)-bob)*.3
}
let last=0
function tick(ms){
 let dt=min(.068,(ms-last)*.001);last=ms
 if(!$('info').open){
 time+=dt
 if(touring){if(time>=24)stopTour();else visit(time/24)}
 else {move(dt);hud()}
 draw()}
 requestAnimationFrame(tick)
}
let start=names.findIndex(s=>s.toLowerCase()===new URLSearchParams(location.search).get('world'))
build(start<0?4:start);hud();draw();$('wait').hidden=true;$('hud').hidden=false;requestAnimationFrame(tick)
