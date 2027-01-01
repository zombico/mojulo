// Brief non-musical sounds. No media loading, timing or simulation dependency.
let sound, enabled=true;
function fx(kind){
 if(!sound||!enabled||sound.state!=='running')return;
 const hit=kind==='hit',n=Math.floor(sound.sampleRate*(hit?.24:.16));
 const buf=sound.createBuffer(1,n,sound.sampleRate),a=buf.getChannelData(0);
 let noise=0;
 for(let i=0;i<n;i++){
  const u=i/n, t=i/sound.sampleRate;
  noise+=((Math.random()*2-1)-noise)*(hit?.29:.052);
  a[i]=hit?(.25*noise+.058*sin(8910*t)+.039*sin(16120*t)+.17*sin(610*t))*Math.exp(-5*u):
   noise*sin(pi*u)*(kind==='roll'?.25:.41);
 }
 const source=sound.createBufferSource();source.buffer=buf;
 source.connect(sound.destination);source.start();
}
$('audio').onclick=()=>{enabled=!enabled;$('audio').textContent=enabled?'Sound on':'Sound off';$('audio').blur()};
const held=new Set(),pulse=new Set(), center=vec(), pointer={x:0,y:0};
let repeat=0, mode='ready', game, recipe, prev, outcome, time=0, acc=0, last=0, orbit=0, tilt=0, drag=null, flash=0, toastEnd=0, shake=0, speed=defaultPace;
const sparks=Array.from({length:22},(_,i)=>{
 const obj=mesh(scene,geo('spark',()=>new T.BoxGeometry(.014,.067,.014)),unlit(i%2?0xffb242:0xffefbc),0,0,0);obj.visible=false;
 return {obj,life:0,v:vec()};
});
function emit(target){
 const [x,y,z]=target.transform.pos;
 for(const s of sparks){
  s.obj.position.set(-y,z+1.11,-x);s.obj.visible=true;s.life=.13+random()*.32;
  s.v.set(random()*6-3,random()*4-.8,random()*6-3);s.obj.quaternion.setFromUnitVectors(up,s.v.clone().normalize());
 }
}
function hud(){
 const s=game.read();
 $('health').textContent=s.hp+' / '+recipe.health;
 $('enemy').textContent=s.enemy+' / '+recipe.enemyHealth;
 $('bar').style.width=100*s.hp/recipe.health+'%';$('foebar').style.width=100*s.enemy/recipe.enemyHealth+'%';
 $('hint').textContent=mode==='fight'?(s.locked?'LOCKED   ·   PAUSE':'FREE CAMERA   ·   PAUSE'):'';
}
function clearKeys(){repeat=0;held.clear();pulse.clear();pointer.x=pointer.y=0;drag=null;$('stick').firstChild.style.transform=''}
function panel(state){
 mode=state;clearKeys();acc=0;last=0;
 const fight=state==='fight',paused=state==='pause';
 $('panel').hidden=fight;$('pause').hidden=!fight;$('touch').hidden=!fight;
 $('choices').hidden=paused;
 $('title').textContent=({ready:'The Last Maple',pause:'Duel paused',win:'Victory',loss:'Defeat'})[state]||'';
 $('eyebrow').textContent=({ready:'Autumn shrine',pause:'N  /  Restart duel',win:'The guard has fallen',loss:'Roll as the blade rises'})[state]||'';
 $('action').textContent=paused?'Resume':state==='ready'?'Begin duel':'Duel again';
 $('toast').textContent='';toastEnd=0;hud();
}
function reset(){
 recipe=setups[Number($('encounter').value)].recipe;
 game=startSwordGame(recipe);outcome='open';prev=game.read();orbit=0;tilt=0;shake=flash=0;
 sparks.forEach(s=>{s.life=0;s.obj.visible=false});
 center.set(0,.568,-recipe.distance*.5);panel('ready');
}
function begin(){
 document.activeElement?.blur();
 try{sound??=new AudioContext();sound.resume().catch(()=>{})}catch{}
 if(mode==='fight')return;
 if(mode!=='pause')reset();
 panel('fight');center.y=1.02;
}
function pause(){if(mode==='fight')panel('pause');else if(mode==='pause')begin()}
$('pace').value=String(speed);
$('pace').onchange=e=>{speed=Number(e.target.value);e.target.blur()};
$('encounter').onchange=e=>{reset();e.target.blur()};
$('begin').onclick=begin;$('pause').onclick=pause;
function notify(text){$('toast').textContent=text;toastEnd=time+.53}
function tick(){
 const once=key=>pulse.has(key);
 const down=key=>Number(held.has(key)||once(key));
 const input={forward:clamp(down('KeyW')-down('KeyS')+pointer.y,-1,1),strafe:clamp(down('KeyD')-down('KeyA')+pointer.x,-1,1),
  fire:once('KeyF')||(held.has('KeyF')&&repeat===0),roll:once('KeyR'),jump:once('KeyJ'),jumpHeld:!!down('KeyJ'),lock:once('KeyQ')?1:0};
 if(game.read().frame && !game.read().locked){
  input.lookDX=orbit/.003;orbit=0;
 }
 repeat=held.has('KeyF')?(repeat+1)%6:0;
 pulse.clear();
 outcome=game.step(input);
 // An open court. Keep both bodies inside its clear radius. No change to the
 // inherited close exchanges, which never approach the boundary.
 for(const body of [game.world.byId.hero,game.world.byId.foe]){
  const p=body.transform.pos,r=Math.hypot(p[0]-.7,p[1]);
  if(r>4.8){p[0]=.7+(p[0]-.7)*4.8/r;p[1]*=4.8/r}
 }
 const s=game.read();
 if(s.hp<prev.hp||s.enemy<prev.enemy){
  const hurt=s.hp<prev.hp;
  fx('hit');emit(hurt?game.world.byId.hero:game.world.byId.foe);
  shake=.036;if(hurt)flash=.86;
  notify(hurt?'Guard hit  −'+(prev.hp-s.hp):'Strike  −'+(prev.enemy-s.enemy));
 }
 if(s.rolling&&!prev.rolling){fx('roll');notify('Dodge')}
 if(game.world.byId.hero.swingT===0)fx('swing');
 prev=s;hud();
 if(outcome!=='open')panel(outcome);
}
function keyDown(code){
 if(code==='Escape'||code==='KeyP'){pause();return}
 if(code==='KeyN'){reset();begin();return}
 if(mode!=='fight'){if(code==='Enter'||code==='Space')begin();return}
 held.add(code);pulse.add(code);
}
window.addEventListener('keydown',e=>{
 if(e.target.tagName==='SELECT')return;
 if(e.code==='Space'||e.code==='Enter'||e.code.startsWith('Arrow'))e.preventDefault();
 if(!e.repeat)keyDown(e.code);
});
window.addEventListener('keyup',e=>held.delete(e.code));
window.addEventListener('blur',()=>{if(mode==='fight')pause();clearKeys()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='fight')pause()});
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];if(e.button===2&&mode==='fight')pulse.add('KeyR')};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointermove=e=>{
 if(!drag)return;
 orbit-=(e.clientX-drag[0])*.006;tilt=clamp(tilt+(e.clientY-drag[1])*.006,-.11,.72);drag=[e.clientX,e.clientY];
};
canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
for(const button of document.querySelectorAll('[data-key]')){
 button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);keyDown(button.dataset.key)};
 button.onpointerup=button.onpointercancel=()=>held.delete(button.dataset.key);
}
const stick=$('stick');
function moveStick(e){
 const r=stick.getBoundingClientRect();
 const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,k=Math.max(Math.hypot(x,y),r.width*.32);
 pointer.x=x/k;pointer.y=-y/k;
 stick.firstChild.style.transform='translate('+pointer.x*75+'%,'+-pointer.y*75+'%)';
}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);moveStick(e)};
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))moveStick(e)};
stick.onpointerup=stick.onpointercancel=()=>{pointer.x=pointer.y=0;stick.firstChild.style.transform=''};
function resize(){
 const w=innerWidth,h=innerHeight;
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(2600000/w/h)));
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=clamp(47+Math.max(0,1-w/h)*36,47,73);camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize);resize();
function render(dt){
 const {hero,foe}=game.world.byId;
 const frozen=mode==='pause', delta=frozen?0:dt;
 time+=delta;
 if(mode==='fight'){
  orbit+=delta*2.1*(Number(held.has('ArrowLeft'))-Number(held.has('ArrowRight')));
  acc+=delta*speed;
  while(acc+1e-10>=1/60 && mode==='fight'){acc-=1/60;tick()}
 }
 const s=game.read(),locked=s.locked||s.frame===0||outcome!=='open';
 ronin.pose(hero,time,delta);guard.pose(foe,time,delta);autumnWind(time,delta);
 const hp=ronin.root.position,fp=guard.root.position;
 const desired=hp.clone().lerp(fp,locked?.5:0);desired.y+=mode==='fight'||frozen?1.02:.568;
 center.lerp(desired,1-Math.exp(-delta*12));
 const yaw=(game.world.camera.camYaw||0)+(locked?1.17+orbit:0);
 const range=(4.68+Math.max(0,s.gap-1.4)*(locked?.82:0))*Math.max(1,.71/camera.aspect);
 const angle=(mode==='ready'?.115:.25)+tilt;
 const dest=vec(sin(yaw)*range*cos(angle),range*sin(angle),cos(yaw)*range*cos(angle)).add(center);
 const distance=Math.hypot(dest.x,dest.z+.7);
 // Elevate above the rim before props can get between the eye and the player.
 if(distance>5.82){
  dest.x*=5.82/distance;dest.z=(dest.z+.7)*5.82/distance-.7;
  dest.y+=Math.min(5,(distance-5.82)*1.32);
 }
 camera.position.copy(dest);camera.position.x+=shake*sin(time*182);camera.lookAt(center);sky.position.copy(camera.position);
 for(const s of sparks)if(s.life>0){
  s.life-=delta;s.v.y-=delta*7;s.obj.position.addScaledVector(s.v,delta);s.obj.visible=s.life>0;
 }
 flash=Math.max(0,flash-delta*3.2);shake=Math.max(0,shake-delta*.3);
 $('wound').style.opacity=flash;
 if(time>toastEnd)$('toast').textContent=mode==='fight'&&foe.swingT!=null&&foe.swingT<.48&&foe.staggerT==null?'◆  Incoming strike  ◆':'';
 renderer.render(scene,camera);
}
function loop(t){render(last?Math.min((t-last)/1000,.1):0);last=t;requestAnimationFrame(loop)}
reset();render(0);$('loading').hidden=true;
requestAnimationFrame(loop);
$('hint').onclick=()=>{if(mode==='fight')pause()};
