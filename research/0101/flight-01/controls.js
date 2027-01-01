let realm='earth',author=0,craft=1,alt=0,mode='adaptive',view=0,speed=1
let spec,line,sim,pilot,live=false,playing=false,acc=0,last=null,dirty=true,trail=[],keys=new Set()
const glass=$('glass'),g=glass.getContext('2d'),map=$('map'),h=map.getContext('2d'),slider=$('slider')
const deg=a=>a*180/Math.PI,fmt=n=>n.toFixed(1),showName=s=>s[0].toUpperCase()+s.slice(1)
const press=(el,active)=>{el.classList.toggle('on',active);el.setAttribute('aria-pressed',active)}
const resetClock=()=>{last=null;acc=0;dirty=true}
function trace(){
 const q=sim.see()
 if(!(sim.tick%4))trail.push([q.x,q.y])
}
function seek(frame){
 playing=live=false;keys.clear();sim=desk.open(spec);trail=[];trace()
 for(let i=0;i<Math.min(line.inputs.length,frame);i++){sim.step(line.inputs[i]);trace()}
 slider.disabled=false;resetClock();report(sim.see())
}
function load(frame=sim?.tick||0){
 const space=realm==='space'
 pilot=study[realm][author]
 const cases=pilot.flights[alt]
 if(!space&&mode==='even')mode='adaptive'
 spec=cases[craft].spec;line=cases[craft].modes[mode]
 layout(spec,space)
 for(const id of ['earth','space'])press($(id),realm===id)
 for(const id of ['adaptive','fixed','first','even'])press($(id),id===mode)
 press($('original'),!alt);press($('divert'),alt);$('even').hidden=!space
 $('first').style.gridColumn=space?'auto':'1 / 3'
 $('pilot').replaceChildren(...study[realm].map(p=>new Option(showName(p.author)+'   /   '+p.title)))
 $('pilot').selectedIndex=author
 $('number').textContent='0'+(author+1)+' / 03'
 $('title').textContent=pilot.title;$('intent').textContent=pilot.intent
 const ref=cases[pilot.reference].spec.craft.name
 $('help').textContent=({adaptive:'The pilot reads the route and vehicle each step. Reference craft · '+ref+'.',
  fixed:'Use the '+ref+'’s original-course inputs. At tape end the controls release and the throttle holds.',
  first:'The author’s first attempt, before testing on the three vehicles.',
  even:'Hold engine power at two pips. The revised pilot can still adjust speed and aim.'})[mode]
 $('scores').replaceChildren(...cases.map((c,i)=>{
   const r=c.modes[mode],b=document.createElement('button')
   b.textContent=c.spec.craft.name
   const score=document.createElement('b')
   score.textContent=r.success?fmt(r.time)+' s':r.finish?'Off goal':r.gates+'/3 gates'
   b.append(score);press(b,i===craft);b.onclick=()=>{craft=i;load()};return b
 }))
 $('keys').textContent='W / S   throttle   ·   ↑ / ↓   nose up / down   ·   '+(space?'A / D   yaw   ·   Q / E   roll   ·   F   engines   ·   R   even':'A / D   bank   ·   sim holds attitude')
 $('footnote').textContent=space?'Orbital trial   /   Enter three beacon volumes in order. The shuttle uses the heavy craft’s handling card. Scenery has no collisions.':
 'Island trial   /   Enter three checkpoint volumes in order. All runs start at 65 m/s, 180 m above sea level. Ground contact ends the trial. Buildings and distant hills are scenery.'
 slider.max=line.inputs.length;seek(frame)
}
function toggle(){
 if(sim.r.end){const manual=live;seek(0);if(manual){live=true;slider.disabled=true}}
 playing=!playing;resetClock()
}
function take(){
 if(live){seek(sim.tick);return}
 if(sim.r.end)seek(0)
 keys.clear();live=playing=true;slider.disabled=true;resetClock();report(sim.see())
}
function changeView(){view=(view+1)%3;dirty=true}
for(const id of ['earth','space'])$(id).onclick=()=>{
 if(realm===id)return
 realm=id;craft=study[realm][author].reference;load(0)
}
for(const id of ['adaptive','fixed','first','even'])$(id).onclick=()=>{mode=id;load()}
$('original').onclick=()=>{alt=0;load()}
$('divert').onclick=()=>{alt=1;load()}
$('pilot').onchange=()=>{author=$('pilot').selectedIndex;load()}
$('play').onclick=toggle;$('take').onclick=take;$('reset').onclick=()=>seek(0)
$('view').onclick=changeView
$('speed').onclick=()=>{speed=speed===1?2:speed===2?4:speed===4?.5:1;$('speed').textContent=speed+'×';resetClock()}
$('next').onclick=()=>seek(line.splits.find(s=>s.tick>sim.tick)?.tick??line.inputs.length)
slider.oninput=()=>seek(+slider.value)
document.addEventListener('click',e=>e.target.closest('button')?.blur())
addEventListener('keydown',e=>{
 if(e.target.tagName==='SELECT'&&!live&&e.code!=='Space')return
 const k=e.code
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault()
 if(e.repeat)return
 if(k==='Space')toggle()
 if(k==='KeyV')changeView()
 if(!live&&(k==='ArrowLeft'||k==='ArrowRight'))seek(Math.max(0,sim.tick+(k==='ArrowRight'?1:-1)))
 keys.add(k)
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();playing=false;resetClock()})
function stick(){
 const axis=(a,b)=>+keys.has(a)-keys.has(b),up=axis('ArrowUp','ArrowDown'),right=axis('KeyD','KeyA')
 return sim.pad({forward:axis('KeyW','KeyS'),lift:up,turn:right,yaw:right,pitch:up,roll:axis('KeyE','KeyQ'),
  power:keys.has('KeyF')?'engines':keys.has('KeyR')?'even':null})
}
function resize(){
 const w=glass.clientWidth,H=glass.clientHeight,dpr=Math.min(1.65,devicePixelRatio)
 renderer.setPixelRatio(dpr);renderer.setSize(w,H,false);camera.aspect=w/H;camera.updateProjectionMatrix()
 for(const c of [glass,map]){
  c.width=Math.round(c.clientWidth*dpr);c.height=Math.round(c.clientHeight*dpr);c.getContext('2d').setTransform(dpr,0,0,dpr,0,0)
 }
 dirty=true
}
new ResizeObserver(resize).observe($('screen'))
const rad=Math.PI/180
function frame(){
 const o=sim.see(),e=sim.e
 const p=vec(o.x,o.y,o.z),f=vec(Math.cos(o.heading)*Math.cos(o.pitch),Math.sin(o.heading)*Math.cos(o.pitch),Math.sin(o.pitch))
 const up=vec(0,0,1),left=vec(-Math.sin(o.heading),Math.cos(o.heading),0)
 const u=sim.space?vec(...e.sfU):f.clone().cross(left).applyAxisAngle(f,o.bank)
 plane.position.copy(p);plane.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f,u.clone().cross(f),u))
 const card=art[spec.craft.frame],size=Math.max(card.span,card.length),d=size*(camera.aspect<1.5?2.3:1.76)
 plane.visible=view!==1
 for(const part of plane.children[0].children){
  if(part.userData.prop)part.rotation.x=e.gaitPhase*3
  if(part.userData.jet)part.scale.setScalar(1.75+1.4*(e.thrust??o.lever))
 }
 if(view===0){
  camera.up.copy(u).lerp(up,.78).normalize()
  if(Math.abs(camera.up.dot(f))>.99)camera.up.copy(u)
  camera.position.copy(p).addScaledVector(f,-d).addScaledVector(camera.up,d*.33)
  camera.lookAt(p.clone().addScaledVector(camera.up,d*.135))
 }else if(view===1){
  camera.position.copy(p);camera.up.copy(u);camera.lookAt(p.clone().add(f))
 }else{
  camera.position.copy(p).addScaledVector(f,-.91*d).addScaledVector(left,-1.18*d).addScaledVector(up,.62*d)
  camera.up.copy(up);camera.lookAt(p)
 }
 dome.position.copy(camera.position);starsMesh.position.copy(camera.position)
 gates.forEach(({group,rim},i)=>{group.visible=i>=o.gate;rim.material.color.set(i===o.gate?0xffab2e:0x75ffff)})
 renderer.render(scene,camera)
 hud(o,p);plot(o);report(o)
}
function hud(o,p){
 const w=glass.clientWidth,H=glass.clientHeight,s=Math.min(1,w/620)
 g.clearRect(0,0,w,H)
 const grad=g.createLinearGradient(0,H-112*s,0,H)
 grad.addColorStop(0,'rgba(1,10,18,0)');grad.addColorStop(1,'rgba(1,10,18,.88)');g.fillStyle=grad;g.fillRect(0,0,w,H)
 if(o.gate<3){
  const point=gates[o.gate].group.position,rel=point.clone().applyMatrix4(camera.matrixWorldInverse)
  const xy=point.clone().project(camera),visible=rel.z<0&&Math.abs(xy.x)<.91&&Math.abs(xy.y)<.83
  const x=visible?(1+xy.x)*w/2:rel.x>=0?w-52*s:52*s
  const y=visible?(1-xy.y)*H/2:H*.46
  const dist=Math.round(point.distanceTo(p))
  g.save();g.translate(x,y);g.fillStyle='#0b1a28dc';g.strokeStyle='#ffcf65';g.lineWidth=1.8
  g.beginPath();g.moveTo(0,-6);g.lineTo(6,0);g.lineTo(0,6);g.lineTo(-6,0);g.closePath();g.fill();g.stroke()
  const yy=Math.max(-y+46,Math.min(H-70-y,-24))
  g.fillRect(-40,yy-10,80,19);g.fillStyle='#ffdc80';g.textAlign='center';g.font='bold 11px monospace'
  g.fillText((visible?'0'+(o.gate+1):rel.x>=0?'▶':'◀')+'  '+dist+' m',0,yy+3);g.restore()
 }
 if(view===1){
  g.save();g.translate(w*.5,H*.5);g.rotate(o.bank);g.strokeStyle='#cffff0';g.shadowColor='#0009';g.shadowBlur=3;g.lineWidth=2
  for(let i=-2;i<=2;i++){const y=(o.pitch/rad-i*5)*H/54;if(Math.abs(y)>H*.27)continue
   for(const j of [-1,1]){g.beginPath();g.moveTo(j*21,y);g.lineTo(j*(i?46:90),y);g.stroke()}}
  g.restore()
 }
 const stats=[['SPEED',fmt(o.speed)+' m/s'],[sim.space?'HEIGHT Δ':'ALTITUDE',Math.round(o.z)+' m'],['BANK',deg(o.bank).toFixed(1)+'°'],['THROTTLE',Math.round(o.lever*100)+'%'],sim.space?['ENGINES',o.enginePips+' / 4']:['CLIMB',fmt(sim.e.climbRate||0)+' m/s']]
 stats.forEach(([label,v],i)=>{
  g.textAlign='center';g.fillStyle='#c8e2e9';g.font='600 '+Math.max(8,11*s)+'px monospace'
  g.fillText(label,(i+.5)*w/5,H-40*s);g.fillStyle='#fff';g.font='bold '+Math.max(10,18*s)+'px monospace'
  g.fillText(v,(i+.5)*w/5,H-16*s)
 })
}
function plot(o){
 const W=map.clientWidth,H=map.clientHeight
 h.clearRect(0,0,W,H);h.lineWidth=1;h.strokeStyle='#243243'
 for(let x=10;x<W;x+=22){h.beginPath();h.moveTo(x,0);h.lineTo(x,H);h.stroke()}
 for(let y=6;y<H;y+=22){h.beginPath();h.moveTo(0,y);h.lineTo(W,y);h.stroke()}
 const z=Math.min((W-25)/(spec.targets[2][0]+120),(H-10)/650)
 const X=x=>10+x*z,Y=y=>H/2-y*z
 h.setLineDash([3,3]);h.strokeStyle='#a3b2c9';h.beginPath();h.moveTo(X(0),Y(0))
 for(const [x,y] of spec.targets)h.lineTo(X(x),Y(y))
 h.stroke();h.setLineDash([])
 spec.targets.forEach(([x,y,,r],i)=>{
  h.beginPath();h.strokeStyle=i===o.gate?'#ffc361':i<o.gate?'#62e5c7':'#9babbc';h.arc(X(x),Y(y),r*z,0,7);h.stroke()
 })
 h.beginPath();h.strokeStyle='#65e6d0';h.lineWidth=2
 trail.forEach(([x,y])=>h.lineTo(X(x),Y(y)));h.lineTo(X(o.x),Y(o.y));h.stroke()
 h.save();h.translate(Math.max(7,Math.min(W-8,X(o.x))),Math.max(8,Math.min(H-8,Y(o.y))));h.rotate(-o.heading)
 h.fillStyle='white';h.beginPath();h.moveTo(7,0);h.lineTo(-5,-4);h.lineTo(-3,0);h.lineTo(-5,4);h.fill();h.restore()
}
function report(o){
 const end=sim.r.end
 $('read').textContent=(live?'LIVE':playing?'PLAYING':end?end.toUpperCase():'REVIEW')+'  /  '+o.gate+' of 3'+(sim.e.stalled?' · STALL':'')
 $('play').textContent=end?'Restart':playing?'Pause':live?'Resume':'Play'
 $('take').textContent=live?'Recording':'Take control';press($('take'),live)
 $('view').textContent='View · '+['Chase','Pilot','Wing'][view]
 $('next').disabled=live||end!==null;slider.value=sim.tick
 document.querySelector('output').textContent=fmt(o.t)+' / '+fmt(live?78:line.time)+' s'
 const r=live?sim.r:line
 $('caption').textContent=live?'Your flight':'Recording'
 $('result').textContent=live?(r.end?(judges[author][realm](r)?'Goal met':r.finish?'Limit missed':r.end):'In flight'):r.success?'Goal met':r.finish?'Limit missed':'Incomplete'
 $('result').style.color=live||r.success?'var(--cyan)':'var(--gold)'
 $('stats').textContent=fmt(r.time)+' s  ·  '+r.gates+'/3  ·  '+(sim.space?fmt(r.endSpeed)+' m/s '+(r.finish?'arrival':'end'):author===1?r.peakG.toFixed(2)+' g lateral':deg(r.maxBank).toFixed(1)+'° peak bank')
}
function update(ms){
 if(last===null)last=ms
 if(playing){
  acc+=Math.min(.18,(ms-last)/1000)*speed*30
  while(acc>=1&&playing){
   sim.step(live?stick():line.inputs[sim.tick]);trace();acc--;dirty=true
   if(sim.r.end)playing=false
  }
 }
 last=ms
 if(dirty){frame();dirty=false}
 requestAnimationFrame(update)
}
window.flightReview={get state(){return sim},get recording(){return line},get live(){return live}}
load(0);resize();requestAnimationFrame(update)
