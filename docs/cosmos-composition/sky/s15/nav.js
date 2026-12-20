const edges=G.outline.flatMap(r=>r.slice(1).map(([u,v],i)=>{let [x,z]=r[i];return [x,z,u,v,u-x,v-z]}))
function exterior(x,z){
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
let layer=0
function candidate(x,z){if(!exterior(x,z))return null;return view?walk(trial.model,x,z,layer):{layer:0,y:floor(z)}}
function valid(x,z){return !!candidate(x,z)}
function advance(x,z){let p=candidate(x,z);if(!p)return;eye.set(x,p.y+1.65,z);layer=p.layer}
let mode=0,focus=V(),eye=V(),yaw=0,pitch=0,dist=70,keys={},drag=null
function sync(){
 let f=V(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch))
 cam.position.copy(mode?eye:focus.clone().addScaledVector(f,-dist));cam.lookAt(cam.position.clone().add(f))
 cam.fov=mode?72:47;cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
function orient(p,t){let v=V(...t).sub(V(...p));dist=v.length();yaw=Math.atan2(v.x,-v.z);pitch=Math.asin(v.y/dist);focus.set(...t);eye.set(...p)}
function ui(){
 $('modes').innerHTML=['Orbit','Walk','Fly'].map((s,i)=>'<button class="'+(mode===i?'on':'')+'" onclick="app.switch('+i+')">'+s+'</button>').join('')
 chooser()
 $('help').textContent=['Drag to orbit · Right drag to pan · Scroll to zoom · Click to inspect','WASD / arrows to walk · Drag to look · Shift to hurry · F to fly','WASD to fly · Q down / E up · Drag to look · Shift for speed'][mode]
 $('pad').classList.toggle('active',!!mode);$('selection').textContent='';dirty=true
}
function jump(i){
 if((i===6||i===7)&&(!view||!trial.model.stairs))i=5
 let sx=trial.model.stairs?.x
 if(i>=5&&i<=8&&view)view=3
 layer=0;mode=0;cut=false
 if(i==1)orient([111,53,170],[86,2,99])
 if(i==2)orient([113,17.8,81.001],[113,3.4,81])
 if(i==3)orient([121.6,13,94],[113,trial.model.stairs?6.15:5.2,81])
 if(i==4)orient([120.5,15.1,91.2],[113,5.8,81])
 if(i==5)orient([113,5.05,86.45],[113,5,81])
 if(i==6)orient([sx,5.05,85.5],[sx,7.08,81])
 if(i==7){layer=1;orient([sx,8.05,78.68],[113,7.28,80.1])}
 if(i==8)orient([113,5.05,75],[113,5,81])
 if(i==9){orient([119,11,87.8],[112.9,4,81]);cut=true}
 if(i>=5&&i<=8)mode=1
 if(!mode)dist*=max(1,1.12/cam.aspect)
 rebuild();ledger();ui();sync()
}
function change(i){
 if(mode===i)return
 sync()
 if(i===1){
  if(!mode){if(view)view=3;return jump(5)}
  let {x,z,y}=cam.position;layer=view&&trial.model.stairs&&y>6.4&&x>109&&x<117&&z>78&&z<84?1:0
  if(!valid(x,z)){if(view)view=3;return jump(5)}
  if(view&&view!==3){view=3;rebuild();ledger()}
  advance(x,z);pitch=cl(pitch,-.25,.25)
 }else if(i===2)eye.copy(cam.position)
 else{dist=8;focus.copy(cam.position).addScaledVector(cam.getWorldDirection(V()),dist)}
 mode=i;ui()
}
function move(dx,dz,dy=0){
 if(!mode)return
 let n=Math.ceil(hypot(dx,dz)/.095)||1
 if(mode===2){eye.add(V(dx,dy,dz));eye.y=cl(eye.y,-4,220);eye.x=cl(eye.x,-100,260);eye.z=cl(eye.z,-80,280)}
 else{for(let k=0;k<n;k++){advance(eye.x+dx/n,eye.z);advance(eye.x,eye.z+dz/n)}
 }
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
 if(k==='KeyR')jump(3)
 if(k==='KeyO')change(0)
 if(k==='KeyF')change(mode===2?1:2)
 if(e.target.tagName==="INPUT"&&k.startsWith("Arrow"))return
 if(!mode&&/^(Key[WASD]|Arrow)/.test(k))change(1)
 if(/^Digit[1-4]$/.test(k))choose(+k.at(-1)-1)}
window.onkeyup=e=>keys[e.code]=false;window.onblur=()=>keys={}
for(let b of $('pad').children){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.k]=true};b.onlostpointercapture=()=>keys[b.dataset.k]=false}
$('tint').onclick=()=>{tint=!tint;$('tint').classList.toggle('on',tint);rebuild()}
$('places').onchange=e=>{let i=e.target.selectedIndex;e.target.selectedIndex=0;e.target.blur();jump(i)}
$('reset').onclick=()=>jump(3)
$('enter').onclick=()=>{if(view)selectView(3,false);jump(5)}
$('climb').onclick=()=>{selectView(3,false);jump(6)}
$('up').onclick=()=>{selectView(3,false);jump(7)}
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
 if(mode===0){focus.set(x,3,z)}else if(mode===2){eye.x=x;eye.z=z}else if(layer!=='steps'&&valid(x,z)){advance(x,z)}else{$('selection').textContent='Choose open ground for the walker.';return}dirty=true}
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
 if(dirty){sync();renderer.render(scene,cam);placeLabel();drawMap();dirty=false}
 requestAnimationFrame(frame)}
window.app={choose,selectView,get trial(){return trial},get physical(){return view?trial.model:oldHouse},switch:change,jump,move,valid,G,get state(){return {view,layer,mode,x:eye.x,z:eye.z,y:eye.y,faces:labels.length}}}
resize();choose(2);frame(0)
