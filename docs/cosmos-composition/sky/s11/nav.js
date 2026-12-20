function ledger(){
 $('section').classList.toggle('on',cut&&step>0)
 $('section').disabled=!step
 $('modules').textContent=bays
 $('count').disabled=step<3

 let [title,unit,total,rows,desc]=ledgers[step]
 $('ledger').innerHTML='<small>Descent 0'+(step+1)+' / 05　 ·　 m²</small><h2>'+title+'</h2>'+unit+'<br><strong>'+fmt(total)+' m²</strong><div class=bar>'+rows.map(([n,v,c])=>'<div style="width:'+100*v/total+'%;background:'+colors[c]+'"></div>').join('')+'</div>'+rows.map(([n,v,c])=>'<div class=row><i style="background:'+colors[c]+'"></i>'+n+'<span>'+fmt(v)+'</span></div>').join('')+'<p>'+desc+'</p><details><summary>All five budgets</summary>'+ledgers.map(([t,u,v])=>'<div class=row>'+t+'<span>'+fmt(v)+' m²</span></div>').join('')+'<p>The first three steps share the original 48 m² footprint. Step 4 uses the remaining side bays. Step 5 uses the shelf and bench tops.</p></details>'
}
$('save').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({units:'m²',ledgers,claims,bays,step,ground:G},null,2)]));a.download='Ochre-S11.json';a.click()}
const edges=G.outline.flatMap(r=>r.slice(1).map(([u,v],i)=>{let [x,z]=r[i];return [x,z,u,v,u-x,v-z]}))
function valid(x,z){
 let ok=false
 for(let [a,b,u,v,dx,dz] of edges){
 if((b>z)!=(v>z)&&x<a+(z-b)*dx/dz)ok=!ok
 if(x<min(a,u)-.3||x>max(a,u)+.3||z<min(b,v)-.3||z>max(b,v)+.3)continue
 let t=cl(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
 if((x-a-t*dx)**2+(z-b-t*dz)**2<.09)return false}
 if(!ok||(hypot(x-55,z-121)<2.46))return false
 for(let [a,b,u,v] of blocks)if((x-cl(x,a,u))**2+(z-cl(z,b,v))**2<.09)return false
 return true
}
let mode=0,focus=V(),eye=V(),yaw=0,pitch=0,dist=70,keys={},drag=null
function sync(){
 let f=V(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch))
 cam.position.copy(mode?eye:focus.clone().addScaledVector(f,-dist));cam.lookAt(cam.position.clone().add(f))
 cam.fov=mode?72:47;cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
function orient(p,t){let v=V(...t).sub(V(...p));dist=v.length();yaw=Math.atan2(v.x,-v.z);pitch=Math.asin(v.y/dist);focus.set(...t);eye.set(...p)}
function ui(){
 $('modes').innerHTML=['Orbit','Walk','Fly'].map((s,i)=>'<button class="'+(mode===i?'on':'')+'" onclick="app.switch('+i+')">'+s+'</button>').join('')
 $('dock').innerHTML=titles.map((s,i)=>'<button class="'+(step===i?'on':'')+'" onclick="app.stage('+i+')"><span>0'+(i+1)+'</span>'+s+'</button>').join('')
 $('help').textContent=['Drag to orbit · Right drag to pan · Scroll to zoom · Click to inspect','WASD / arrows to walk · Drag to look · Shift to hurry · F to fly','WASD to fly · Q down / E up · Drag to look · Shift for speed'][mode]
 $('pad').classList.toggle('active',!!mode);$('selection').textContent='';dirty=true
}
function jump(i){
 if(i>=11&&i<=13&&!step)step=1
 cut=i===10||i===14
 if(i>=10) {
 if(i===10&&!step){orient([122,12,98],[113,7,81])}else if(i===10){orient([118.5,13,91.3],[113,4,81]);dist*=max(1,1.04/cam.aspect)}
 if(i===14){orient([113,16,81.001],[113,3.4,81]);dist*=max(1,1.05/cam.aspect)}
 if(i===11)orient([113,5.05,86.45],[113,4.9,80])
 if(i===12)orient([113,5.05,82.78],[111.45,4.96,79.3])
 if(i===13)orient([113,5.05,75],[113,5,81])
 mode=cut?0:1;stage(step);sync();return}
 rebuild();ledger()
 mode=0
 if(i==1){orient([111,53,170],[86,2,99]);dist*=max(1.06,1.28/cam.aspect)}
 if(i==2){orient([87,99,98.01],[87,0,98]);dist*=max(1,1.02/cam.aspect)}
 if(i==9)orient([118,21,97],[99,9,81])
 if(i>=3&&i<9){
 let [x,z,u,v]=[[120,86.56,91,86.1],[75,75,110,75],[96.5,86.4,96.5,74],[104.4,86.96,102,84.75],[91,96.7,91,80],[58,121,86,88]][i-3]
 mode=1;orient([x,floor(z)+1.65,z],[u,floor(z)+(i===6?1.5:1.65),v])
 }
 ui();sync()
}
function change(i){
 if(mode===i)return
 sync()
 if(i===1){
 let {x,z}=cam.position
 if(!valid(x,z))return jump(11)
 if(cut){cut=false;rebuild();ledger()}
 eye.set(x,floor(z)+1.65,z);pitch=cl(pitch,-.25,.25)
 }else if(i===2)eye.copy(cam.position)
 else{dist=12;focus.copy(cam.position).addScaledVector(cam.getWorldDirection(V()),dist)}
 mode=i;ui()
}
function stage(i){if(!i&&cut){orient([122,12,98],[113,7,81]);mode=0}if(i&&!step&&cut){orient([118.5,13,91.3],[113,4,81]);dist*=max(1,1.04/cam.aspect)}step=i;rebuild();ledger();ui();if(mode===1&&!valid(eye.x,eye.z)){eye.set(113,5.05,86.45);yaw=0;pitch=0}}
function move(dx,dz,dy=0){
 if(!mode)return
 let n=Math.ceil(hypot(dx,dz)/.095)||1
 if(mode===2){eye.add(V(dx,dy,dz));eye.y=cl(eye.y,-4,220);eye.x=cl(eye.x,-100,260);eye.z=cl(eye.z,-80,280)}
 else{for(let k=0;k<n;k++){if(valid(eye.x+dx/n,eye.z))eye.x+=dx/n;if(valid(eye.x,eye.z+dz/n))eye.z+=dz/n}
 eye.y=floor(eye.z)+1.65}
 dirty=true
}
const cv=$('world')
cv.oncontextmenu=e=>e.preventDefault()
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,0,e.button]}
cv.onpointermove=e=>{
 if(!drag)return
 let dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY,drag[2]+abs(dx)+abs(dy),drag[3]]
 if(!mode&&(drag[3]||e.shiftKey)){focus.x-=dist*.0013*(cos(yaw)*dx-sin(yaw)*dy);focus.z-=dist*.0013*(sin(yaw)*dx+cos(yaw)*dy)}
 else{yaw+=dx*(mode?.004:-.005);pitch=cl(pitch+dy*(mode?-.004:.005),-1.5707,1.5707)}
 dirty=true}
cv.onpointerup=e=>{
 if(drag&&drag[2]<5){
 let b=cv.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},cam)
 let hit=ray.intersectObject(city)[0]
 $('selection').textContent=hit?labels[hit.faceIndex]:''}
 drag=null}
cv.onlostpointercapture=()=>drag=null
cv.onwheel=e=>{e.preventDefault();if(!mode)dist=cl(dist*Math.exp(cl(e.deltaY*.001,-1,1)),.45,220);else move(-sin(yaw)*e.deltaY*.008,cos(yaw)*e.deltaY*.008);dirty=true}
window.onkeydown=e=>{
 if(e.target.tagName==='SELECT'||(e.target.tagName==='INPUT'&&e.code.startsWith('Arrow')))return
 let k=e.code
 if(k.startsWith('Arrow'))e.preventDefault()
 keys[k]=true;if(e.repeat)return
 if(k==='KeyR')jump(10)
 if(k==='KeyO')change(0)
 if(k==='KeyF')change(mode===2?1:2)
 if(e.target.tagName==="INPUT"&&k.startsWith("Arrow"))return
 if(!mode&&/^(Key[WASD]|Arrow)/.test(k))change(1)
 if(/^Digit[1-5]$/.test(k))stage(+k.at(-1)-1)}
window.onkeyup=e=>keys[e.code]=false;window.onblur=()=>keys={}
for(let b of $('pad').children){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.k]=true};b.onlostpointercapture=()=>keys[b.dataset.k]=false}
$('tint').onclick=()=>{tint=!tint;$('tint').classList.toggle('on',tint);rebuild()}
$('places').onchange=e=>{jump(e.target.selectedIndex);e.target.selectedIndex=0;e.target.blur()}
$('reset').onclick=()=>jump(10)
$('enter').onclick=()=>jump(11)
$('section').onclick=()=>{if(!cut)jump(10);else{cut=false;orient([122,12,98],[113,7,81]);mode=0;stage(step)}}
$('over').onclick=()=>jump(14)
$('count').oninput=e=>{bays=+e.target.value;stage(step)}

const map=$('map'),ctx=map.getContext('2d')
function drawMap(){
 let m=ctx;m.setTransform(6,0,0,6,-216,-414);m.clearRect(0,0,200,200)
 for(let p of G.zones){m.fillStyle=colors[p.col];m.beginPath();for(let [[x,z],[a,b],[c,d]] of p.tri){m.moveTo(x,z);m.lineTo(a,b);m.lineTo(c,d);m.closePath()}m.fill();m.lineWidth=.06;m.strokeStyle=m.fillStyle;m.stroke()}
 {m.fillStyle='#442e24';for(let x of [91,102])m.fillRect(x-1.8,84.3,3.6,.9)}
 m.strokeStyle='#14262a';m.lineWidth=.48;m.strokeRect(108.6,77.6,8.8,6.8)
 if(step){m.fillStyle=colors[3];m.fillRect(112,78,2,6)}
 const v=mode?eye:focus
 m.save();m.translate(v.x,v.z);m.rotate(yaw);m.beginPath();m.moveTo(0,-2);m.lineTo(-1,1);m.lineTo(0,.6);m.lineTo(1,1);m.closePath();m.fillStyle='#153338';m.fill();m.strokeStyle='white';m.lineWidth=.26;m.stroke();m.restore()
 m.fillStyle='#214742';m.font='2.1px system-ui';m.fillText('N ↑',130,74);m.fillRect(123,123,10,.25);m.fillText('10 m',123,122)
 $('pos').textContent=(mode?'Eye':'Pivot')+'   X '+v.x.toFixed(1)+'   Y '+v.y.toFixed(1)+'   Z '+v.z.toFixed(1)+' m'
}
map.onclick=e=>{let r=map.getBoundingClientRect(),x=36+(e.clientX-r.left)*620/r.width/6,z=69+(e.clientY-r.top)*350/r.height/6
 if(mode===0){focus.set(x,3,z)}else if(mode===2){eye.x=x;eye.z=z}else if(valid(x,z)){eye.set(x,floor(z)+1.65,z)}else{$('selection').textContent='Choose open ground for the walker.';return}dirty=true}
function resize(){let w=cv.clientWidth,h=cv.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/h;dirty=true}
new ResizeObserver(resize).observe(cv)
let last=0
function frame(t){
 let dt=min(.09,(t-last)/1000);last=t
 let f=+(keys.KeyW||keys.ArrowUp||0)-(keys.KeyS||keys.ArrowDown||0),s=+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0),up=+(keys.KeyE||0)-(keys.KeyQ||0)
 if(mode&&(s||f||up)){
 let d=dt*(mode===2?9:3.6)*(keys.ShiftLeft||keys.ShiftRight?2.4:1)/max(1,hypot(f,s))
 let l=f*(mode===2?cos(pitch):1)
 move((sin(yaw)*l+cos(yaw)*s)*d,(-cos(yaw)*l+sin(yaw)*s)*d,(up+f*sin(pitch))*d)}
 if(dirty){sync();renderer.render(scene,cam);drawMap();dirty=false}
 requestAnimationFrame(frame)}
window.app={stage,switch:change,jump,move,valid,G,get claims(){return claims},get ledgers(){return ledgers},get state(){return {step,bays,cut,mode,x:eye.x,z:eye.z,y:eye.y,faces:labels.length}}}
resize();jump(10);frame(0)
