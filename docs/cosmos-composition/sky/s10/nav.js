const titles=['Ground','Masses','Openings','Market','Trays'],sum=a=>a.reduce((p,q)=>p+q,0)
const walls=sum(G.heights)*28,gables=66.56,roofs=48*hypot(4,2.08)
const ledgers=[
 ['Build the land','Connected ground',G.total,G.pieces.map(p=>[p.name,p.area,p.col]),'A 430 m² quay gains support on the west, a street and access to the light. 59.49 m² of overlapping claims are counted only once.'],
 ['Claim the ground','Connected ground',G.total,[['Four warehouses',192,5],['Light footprint',G.zones[4].area,5],['Quay walk',80,3],['Three alleys',54,3],['Rear passage',190,3],['Market strips',24.96,1],['Kerb',18.92,4],['Unassigned',G.zones.at(-1).area,0]],'The new masses expose '+fmt(walls+gables)+' m² of vertical envelope and '+fmt(roofs)+' m² of pitched roof. Reserved paths stay open.'],
 ['Cut the walls','Warehouse elevations',walls+gables,[['8 door recesses',41.6,1],['72 window recesses',100.8,7],['Wall field',walls-142.4,0],['Solid gables',gables,0]],'The recesses are 15 cm deep. Jambs, heads and sills add 60.48 m² of reveal surface. Door thresholds are excluded.'],
 ['Fit the market','Two reserved strips',24.96,[['Two counters',6.48,1],['Open strip',18.48,0]],'Two counters expose 6.48 m² of worktop. Canopies use overhead space. Four balconies separately add 10.20 m² of ledge, with no ground charge.'],
 ['Spend the worktop','Counter surfaces',6.48,[['10 trays × 0.36 m²',3.6,6],['Clear worktop',2.88,1]],'Each tray belongs to its counter. The fruit is illustrative. The ledger stops at the tray tops. Choose Market to inspect them.']
]
function ledger(){
 let [title,unit,total,rows,desc]=ledgers[step]
 $('ledger').innerHTML='<small>Descent 0'+(step+1)+' / 05　 ·　 m²</small><h2>'+title+'</h2>'+unit+'<br><strong>'+fmt(total)+' m²</strong><div class=bar>'+rows.map(([n,v,c])=>'<div style="width:'+100*v/total+'%;background:'+colors[c]+'"></div>').join('')+'</div>'+rows.map(([n,v,c])=>'<div class=row><i style="background:'+colors[c]+'"></i>'+n+'<span>'+fmt(v)+'</span></div>').join('')+'<p>'+desc+'</p><details><summary>All five budgets</summary>'+ledgers.map(([t,u,v])=>'<div class=row>'+t+'<span>'+fmt(v)+' m²</span></div>').join('')+'<p>Ground is reused in steps 1 and 2. Later steps switch to walls, then a subset of ground, then worktops.</p></details>'
}
$('save').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({units:'m²',ledgers,ground:G},null,2)]));a.download='Ochre-S10.json';a.click()}
const edges=G.outline.flatMap(r=>r.slice(1).map(([u,v],i)=>{let [x,z]=r[i];return [x,z,u,v,u-x,v-z]}))
function valid(x,z){
 let ok=false
 for(let [a,b,u,v,dx,dz] of edges){
 if((b>z)!=(v>z)&&x<a+(z-b)*dx/dz)ok=!ok
 if(x<min(a,u)-.3||x>max(a,u)+.3||z<min(b,v)-.3||z>max(b,v)+.3)continue
 let t=cl(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
 if((x-a-t*dx)**2+(z-b-t*dz)**2<.09)return false}
 if(!ok||(step&&hypot(x-55,z-121)<2.46))return false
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
 if(!valid(x,z))return jump(3)
 eye.set(x,floor(z)+1.65,z);pitch=cl(pitch,-.25,.25)
 }else if(i===2)eye.copy(cam.position)
 else{dist=12;focus.copy(cam.position).addScaledVector(cam.getWorldDirection(V()),dist)}
 mode=i;ui()
}
function stage(i){step=i;rebuild();ledger();ui();if(mode===1&&!valid(eye.x,eye.z))jump(3)}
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
 if(e.target.tagName==='SELECT')return
 let k=e.code
 if(k.startsWith('Arrow'))e.preventDefault()
 keys[k]=true;if(e.repeat)return
 if(k==='KeyR')jump(1)
 if(k==='KeyO')change(0)
 if(k==='KeyF')change(mode===2?1:2)
 if(!mode&&/^(Key[WASD]|Arrow)/.test(k))change(1)
 if(/^Digit[1-5]$/.test(k))stage(+k.at(-1)-1)}
window.onkeyup=e=>keys[e.code]=false;window.onblur=()=>keys={}
for(let b of $('pad').children){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.k]=true};b.onlostpointercapture=()=>keys[b.dataset.k]=false}
$('tint').onclick=()=>{tint=!tint;$('tint').classList.toggle('on',tint);rebuild()}
$('places').onchange=e=>{jump(e.target.selectedIndex);e.target.selectedIndex=0;e.target.blur()}
$('reset').onclick=()=>jump(1)
const map=$('map'),ctx=map.getContext('2d')
function drawMap(){
 let m=ctx;m.setTransform(6,0,0,6,-216,-414);m.clearRect(0,0,200,200)
 for(let p of step?G.zones:G.pieces){m.fillStyle=colors[p.col];m.beginPath();for(let [[x,z],[a,b],[c,d]] of p.tri){m.moveTo(x,z);m.lineTo(a,b);m.lineTo(c,d);m.closePath()}m.fill();m.lineWidth=.06;m.strokeStyle=m.fillStyle;m.stroke()}
 if(step>=3){m.fillStyle='#442e24';for(let x of [91,102])m.fillRect(x-1.8,84.3,3.6,.9)}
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
window.app={stage,switch:change,jump,move,valid,G,ledgers,get state(){return {step,mode,x:eye.x,z:eye.z,y:eye.y,faces:labels.length}}}
resize();stage(4);jump(1);frame(0)
