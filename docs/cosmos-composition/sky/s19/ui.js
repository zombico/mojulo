const $=id=>document.getElementById(id),V=(...a)=>new T.Vector3(...a),renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(min(1.65,devicePixelRatio))
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
const scene=new T.Scene(),cam=new T.PerspectiveCamera(49,1,.04,200),geo=new T.BufferGeometry()
geo.setAttribute('position',new T.Float32BufferAttribute(triangles,3))
geo.computeVertexNormals()
let colors=[]
for(let t of tones)for(let i=0;i<3;i++)colors.push(t,t,t)
geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
const clay=new T.MeshStandardMaterial({color:0xf9e9d5,roughness:.96,side:T.DoubleSide,vertexColors:true})
clay.shadowSide=T.DoubleSide
const model=new T.Mesh(geo,clay)
model.castShadow=model.receiveShadow=true;scene.add(model)
scene.background=new T.Color(0xefe4d3);scene.fog=new T.FogExp2(0xeee2d0,.008)
const sun=new T.DirectionalLight(0xfff4e3,2.15)
sun.position.set(-19,36,22);sun.target.position.set(1,0,-1)
Object.assign(sun.shadow.camera,{left:-34,right:34,top:32,bottom:-32,near:.5,far:118})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00016;sun.shadow.normalBias=.026;sun.shadow.radius=2.1
scene.add(sun,sun.target,new T.HemisphereLight(0xfff9ef,0xcfaa90,1.02))
const rt=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
const mat=new T.ShaderMaterial({uniforms:{src:{value:rt.texture},dep:{value:rt.depthTexture},sz:{value:new T.Vector2()}},
vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`uniform sampler2D src,dep;
uniform vec2 sz;
varying vec2 p;
vec3 pos(vec2 a){
 float z=texture2D(dep,a).r;
 float h=8./(200.-z*199.96);
 return vec3((a-.5)*vec2(sz.x/sz.y,1.)*.91145*h,-h);
}
void main(){
 vec3 c=texture2D(src,p).rgb;
 vec3 o=pos(p);
 vec3 n=normalize(cross(dFdx(o),dFdy(o)));
 float ao=0.;
 float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))*6.283;
 vec2 angle=vec2(cos(phase),sin(phase));
 float radius=clamp(1.7*sz.y/(-o.z),10.,120.);
 for(int i=0;i<32;i++){
   float t=(float(i)+.5)/32.;
   vec2 delta=angle*(1.6+radius*t*t)/sz;
   vec3 v=pos(p+delta)-o;
   float d=length(v);
   ao+=max(0.,dot(n,v)/max(.0001,d)-.105)*(1.-smoothstep(.15,2.1,d));
   angle=mat2(-.7374,.6755,-.6755,-.7374)*angle;
 }
 c*=exp(-ao*.152);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`})
screen.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
function paint(){
 renderer.setRenderTarget(rt);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(screen,ortho)
}

let previous=null
function compareModel(old){
 $('ref').hidden=true;$('compare').classList.remove('on')
 if(old&&!previous){
  const p=original(),g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p.triangles,3))
  g.computeVertexNormals()
  const rgb=new Float32Array(p.triangles.length)
  p.tones.forEach((t,i)=>rgb.fill(t,9*i,9*i+9))
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  previous=g
 }
 model.geometry=old?previous:geo
 $('old').classList.toggle('on',old);$('new').classList.toggle('on',!old)
 $('version').textContent=old?'SKY 18  /  BEFORE':'SKY 19  /  SCULPTURE'
 renderer.shadowMap.needsUpdate=true;dirty=true
}
$('old').onclick=()=>compareModel(true);$('new').onclick=()=>compareModel(false)
$('falls').onclick=()=>jump(10)

let pos,yaw,pitch,focus,radius,mode,dirty=true,selected,follow=null,pressed={},drag=null,eyeY
const views=[['Overview',[2.4,6.7,31.5],[2.35,1.2,-1]],['Trail',N.trail,up(N.bend,1.47)],['Market',[-7.62,0,5.75],[-10.25,1,-2]],['Bridge',N.crown,[14,2.3,-3]],['Maple',[9,0,3.4],[15,2.9,-3]],['Stairs',N.foot,up(N.elbow,3)],['Bell',N.bell,[2,1.0,1.4]],['Under arch',[3,-4.5,3.6],[-.25,-2.12,-2.9]],['Reverse',[2,9,-15],[2,0,1]],['Plan',[2,54,1],[2,0,0]],['Falls',[.95,2.7,-2.5],[-4.4,1.9,-12.25]]]
function look(a,b){let [x,y,z]=sub(b,a);yaw=atan2(x,-z);pitch=atan2(y,hypot(x,z))}
const direction=()=>[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)]
const eye=()=>mode==='walk'?[pos[0],eyeY+1.62,pos[2]]:pos
function refresh(){
 for(let k of ['walk','fly','orbit'])$(k).classList.toggle('on',mode===k)
 $('views').querySelectorAll('button').forEach((e,j)=>e.classList.toggle('on',selected===j))
 $('tour').textContent=follow?'■ Stop':'▶ Tour'
 $('pad').className=mode==='orbit'?'bar':'bar active'
 $('hint').textContent=follow?'Guided walk · Drag or move to take over':mode==='orbit'?'Drag to orbit · Right drag to pan · Scroll to zoom':mode==='fly'?'Fly · WASD · Q / E height · Drag to look':'Walk · WASD or arrows · Drag to look · Shift to hurry'
 dirty=true
}
function stop(){if(follow){follow=null;refresh()}}
function jump(i){
 stop();$('ref').hidden=true;$('compare').classList.remove('on')
 let [name,a,b]=views[i];selected=i;pos=a.slice();eyeY=a[1];mode=i===0||i>=8?'orbit':'walk';focus=b.slice();radius=hypot(...sub(a,b));look(eye(),b);refresh()
}
function setMode(k){
 stop()
 if(mode===k)return
 let p=eye()
 if(k==='walk'){
 let choices=[]
 sample(p[0],p[2],(y,w)=>{if(w&&valid(p[0],p[2],y))choices.push(y)})
 if(!choices.length)return jump(1)
 eyeY=choices.sort((a,b)=>abs(a-p[1]+1.62)-abs(b-p[1]+1.62))[0]
 pos=[p[0],eyeY,p[2]];pitch=cl(pitch,-.31,.31)
 }else{
 pos=p.slice()
 if(k==='orbit'){radius=8;focus=plus(pos,mul(direction(),radius))}
 }
 mode=k;selected=-1;refresh()
}
function orbit(){pos=sub(focus,mul(direction(),radius));dirty=true}
const canvas=$('world')
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{stop();canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.button]}
canvas.onlostpointercapture=()=>drag=null
canvas.onpointermove=e=>{
 if(!drag)return
 let dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 drag[0]=e.clientX;drag[1]=e.clientY
 if(mode==='orbit'&&drag[2]===2)focus=plus(focus,mul([dx*cos(yaw),-dy,dx*sin(yaw)],-radius*.00135))
 else {let f=mode==='orbit'?-.004:.004;yaw+=dx*f;pitch=cl(pitch-dy*f,-1.565,1.565)}
 if(mode==='orbit')orbit()
 dirty=true
}
canvas.onwheel=e=>{if(mode==='orbit'){radius=cl(radius*Math.exp(e.deltaY*.001),1,88);orbit()}}
function start(path){
 if(follow&&follow.path===path){stop();return}
 jump(path===lower?3:1);pos=path[0].slice();eyeY=pos[1];look(pos,path[1]);pitch=-.05;selected=-1
 follow={path,i:1};refresh()
}
function guide(dist){
 while(follow&&dist>1e-7){
 let target=follow.path[follow.i],dx=target[0]-pos[0],dz=target[2]-pos[2],length=hypot(dx,dz)
 if(length<1e-6){if(++follow.i===follow.path.length){let bell=follow.path===route;stop();look(eye(),bell?[19.7,8.6,-12.83]:[0,-2,1]);dirty=true;return}continue}
 let s=min(length,.04,dist)
 let p=step(pos,pos[0]+dx*s/length,pos[2]+dz*s/length)
 if(!p){stop();$('hint').textContent='Path blocked';return}
 let a=atan2(dx,-dz)-yaw;yaw+=atan2(sin(a),cos(a))*s*2.4
 pitch+=(cl((target[1]-pos[1])/length*.48,-.5,.34)-.07-pitch)*s*2
 pos=p;dist-=s;dirty=true
 }
}
function move(dx,dz){
 let n=Math.ceil(hypot(dx,dz)/.036)
 for(let i=0;i<n;i++){
 let x=pos[0]+dx/n,z=pos[2]+dz/n
 pos=step(pos,x,z)||step(pos,x,pos[2])||step(pos,pos[0],z)||pos
 }
 dirty=true
}
let last=performance.now()
function frame(t){
 let dt=min((t-last)/1000,.085);last=t
 if(follow)guide(2.64*dt)
 let key=k=>+!!pressed[k],u=key('w')+key('arrowup')-key('s')-key('arrowdown'),v=key('d')+key('arrowright')-key('a')-key('arrowleft'),h=key('e')-key('q')
 if(u||v||h){
  let speed=dt*(pressed.shift?5.45:2.92)/max(1,hypot(u,v))
  if(mode==='orbit')setMode('walk')
  let x=sin(yaw)*u+cos(yaw)*v,z=-cos(yaw)*u+sin(yaw)*v
  if(mode==='walk')move(x*speed,z*speed)
  else {pos=plus(pos,mul([x,h+u*sin(pitch),z],speed*2));dirty=true}
 }
 if(mode==='walk'&&abs(eyeY-pos[1])>.0001){eyeY+=(pos[1]-eyeY)*(1-Math.exp(-19*dt));dirty=true}
 if(dirty){
 cam.position.set(...eye());cam.lookAt(V(...plus(eye(),direction())));paint();dirty=false
 if(!$('panel').hidden)drawMap()
 }
 requestAnimationFrame(frame)
}
function drawMap(){
 const m=$('map').getContext('2d');m.setTransform(10,0,0,10,230,165);m.fillStyle='#ded7c4';m.fillRect(-24,-18,55,40)
 m.fillStyle='#80aaa3';m.fillRect(-6,-20,12,45)
 for(let s of surfaces){m.beginPath();for(let [x,y,z] of s.points)m.lineTo(x,z);m.closePath();m.fillStyle=s.kind==='roof'?'#ab7861':s.group==='ascent'?'#ad9f8d':'#fffaf0';m.fill()}
 for(let p of [route,lower]){m.lineWidth=.35;m.strokeStyle=p===route?'#b26312':'#175678';m.beginPath();for(let [x,y,z] of p)m.lineTo(x,z);m.stroke()}
 m.fillStyle='#163d30';m.beginPath();m.arc(root[0],root[2],1.98,0,tau);m.fill()
 m.fillStyle='#b62b14';m.beginPath();m.arc(pos[0],pos[2],.49,0,tau);m.fill()
 $('readout').textContent='XYZ  '+pos.map(n=>n.toFixed(2)).join(' / ')+' m'
}
$('views').innerHTML=views.slice(0,9).map((v,i)=>'<button>'+v[0]+'</button>').join('')
$('views').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>jump(i))
for(let k of ['orbit','walk','fly'])$(k).onclick=()=>setMode(k)
$('reset').onclick=()=>jump(0);$('tour').onclick=()=>follow?stop():start(route)
$('low').onclick=$('water').onclick=()=>start(lower);$('air').onclick=()=>jump(9)
$('compare').onclick=()=>{stop();$('ref').hidden=!$('ref').hidden;$('compare').classList.toggle('on',!$('ref').hidden)}
$('info').onclick=()=>{$('rainPanel').hidden=true;$('rain').classList.remove('on');$('panel').hidden=!$('panel').hidden;dirty=true}
$('rows').innerHTML=Object.entries(areas).filter(([g])=>g!=='roof').map(([g,v])=>'<div>'+g+'<b>'+v.toFixed(2)+'</b></div>').join('')
onkeydown=e=>{let k=e.key.toLowerCase();if(k==='b'&&!e.repeat)compareModel(model.geometry===geo);if(k==='r')jump(0);if(k==='f')setMode(mode==='fly'?'walk':'fly');if(k==='escape')jump(0);if(k.startsWith('arrow'))e.preventDefault();pressed[k]=true;stop()}
onkeyup=e=>pressed[e.key.toLowerCase()]=false
onblur=()=>pressed={}
for(let b of $('pad').children){b.onpointerdown=e=>{stop();pressed[b.dataset.key]=true;b.setPointerCapture(e.pointerId)};b.onlostpointercapture=()=>pressed[b.dataset.key]=false}
onresize=()=>{renderer.setSize(innerWidth,innerHeight);renderer.getDrawingBufferSize(mat.uniforms.sz.value);rt.setSize(mat.uniforms.sz.value.x,mat.uniforms.sz.value.y);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();dirty=true}
window.study={jump,start,guide,move,route,lower,get pos(){return pos},valid}
jump(0);onresize();requestAnimationFrame(frame)
const changes=[FINAL_DELTA,DEEP_DELTA]
function shadeMap(i=0){
 const data=changes[i],m=$('changes').getContext('2d')
 m.setTransform(10,0,0,10,230,165);m.fillStyle='#e6e0cf';m.fillRect(-24,-18,55,40)
 m.fillStyle='#a3b9b5';m.fillRect(-6,-20,12,45)
 for(let s of surfaces){
  m.beginPath();for(let [x,y,z] of s.points)m.lineTo(x,z);m.closePath();m.fillStyle=s.kind==='roof'?'#f4eee2':'#fffaf0';m.fill()
 }
 for(let [x,z,a,b] of data.bins){
  m.fillStyle=a>b?'#a9461d':'#00648c';m.fillRect(x/4-.125,z/4-.125,.26,.26)
 }
 const r=data.cells.market,c=data.cells.plaza
 $('stats').innerHTML='<b>'+ (i?'Rejected overhang':'Current sculpture')+'</b><br>Market floor open to rain · '+(r.exposedAfter/r.samples*100).toFixed(1)+'%<br>S18 baseline · 28.2%<p>Across all receivers, '+data.totals.sheltered.toLocaleString('en-US')+' cells gained shelter and '+data.totals.opened.toLocaleString('en-US')+' lost it.</p>'
 for(let n of [0,1])$('test'+n).classList.toggle('on',i===n)
}
$('test0').onclick=()=>shadeMap(0);$('test1').onclick=()=>shadeMap(1)
$('rain').onclick=()=>{$('rainPanel').hidden=!$('rainPanel').hidden;$('panel').hidden=true;$('rain').classList.toggle('on',!$('rainPanel').hidden)}
shadeMap()
