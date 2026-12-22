const $=id=>document.getElementById(id)
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,30)
scene.add(new T.HemisphereLight(0xfff6e2,0xbcac9e,1.48))
function lamp(c,x,y,z,p){
 const a=new T.DirectionalLight(c,p);a.position.set(x,y,z);scene.add(a);return a
}
const key=lamp(0xffeed6,-2.5,4,3,2.25);key.castShadow=true;key.shadow.mapSize.set(2048,2048)
Object.assign(key.shadow.camera,{left:-1.6,right:1.6,top:2.15,bottom:-1});key.shadow.normalBias=.002;key.shadow.bias=-.00025
lamp(0xb2e4ff,2,2,-3,2.7);lamp(0xffd899,1,.6,3,.45)
function disc(y,w,d,col){
 const o=new T.Mesh(new T.CylinderGeometry(w,w+.006,d,96),new T.MeshStandardMaterial({color:col,roughness:.93}));o.position.y=y;o.receiveShadow=true;scene.add(o)
}
disc(-.022,.39,.044,0x7e6651);disc(-.05,.40,.014,0xd8a66e);disc(-.075,.409,.036,0x3d4442)
const marker=new T.Mesh(new T.SphereGeometry(.014,16,12),new T.MeshBasicMaterial({color:0xffcf70,depthTest:false}));marker.renderOrder=5;scene.add(marker)
const ray=new T.Line(new T.BufferGeometry().setFromPoints([V(),V()]),new T.LineBasicMaterial({color:0xffc670,depthTest:false}));ray.frustumCulled=false;ray.renderOrder=4;scene.add(ray)
let avatar,overlay,angle=.86,pitch=.13,zoom=1,aim=.82,playing=false,phase=.5,rigOn=false,mono=false,last=0,overrides={},traits,dirty=true
function cameraSet(){
 const w=$('stage').clientWidth,h=$('stage').clientHeight,a=w/h
 renderer.setSize(w,h,false)
 const y=Math.max(1,.99/a*.74)/zoom
 Object.assign(camera,{left:-a*y,right:a*y,top:y,bottom:-y})
 const z=aim>1.3?.035:.124
 camera.position.set(4*Math.sin(angle)*Math.cos(pitch),aim+4*Math.sin(pitch),z+4*Math.cos(angle)*Math.cos(pitch));camera.lookAt(0,aim,z);camera.updateProjectionMatrix();dirty=true
}
const executor=createExecutor()
function update(){
 traits=structuredClone(input);traits.body.armScale=+$('arms').value/100;traits.body.breadth=+$('width').value/100;traits.motion={...overrides}
 traits.body.physique=$('physique').value
 const {actor,receipt}=executor.compile(traits,+$('episode').value)
 $('receipt').textContent=receipt.operation+' · '+receipt.builds+' builds / '+receipt.updates+' updates'
 if(actor!==avatar){
 if(avatar){scene.remove(avatar.mesh,overlay);avatar.mesh.geometry.dispose();avatar.mesh.material.dispose();avatar.mesh.skeleton.dispose();overlay.geometry.dispose();overlay.material.dispose()}
 avatar=actor
 scene.add(avatar.mesh)
 overlay=new T.SkeletonHelper(avatar.mesh);overlay.material.depthTest=false;overlay.renderOrder=8;scene.add(overlay)
 const C=overlay.geometry.attributes.color
 for(let i=0;i<C.count;i++)C.setXYZ(i,1,.71,.24)
 }
 const {soul,frame,exp}=avatar.record
 $('armsOut').textContent=Math.round((frame.upper+frame.fore)*1000)+' mm'
 $('widthOut').textContent=Math.round(2*frame.shoulder*1000)+' mm across shoulders'
 $('history').textContent='Recent loads · '+exp.history.join(' / ')+' kg. '+(exp.spread?'The unexpected light case makes her keep more reach in reserve.':'The remembered weights agree. She offers the vessel farther.') 
 for(let a of ['tuck','reserve']){$(a).value=Math.round(soul.motion[a]*100);$(a+'Out').textContent=$(a).value+'% · '+soul.sources[a]}
 $('source').textContent=JSON.stringify(avatar.record,null,2)
 dirty=true
}
function render(){
 const goal=+$('goal').value/1000,a=executor.sample(phase,goal)
 const mat=avatar.mesh.material
 if(mat.vertexColors===mono){mat.vertexColors=!mono;mat.needsUpdate=true}
 mat.color.set(mono?0xc99a73:0xffffff)
 overlay.visible=rigOn
 marker.visible=ray.visible=a.shortfall>.002
 marker.position.set(0,a.height,a.requested)
 ray.geometry.attributes.position.setXYZ(0,0,a.height,a.actual);ray.geometry.attributes.position.setXYZ(1,0,a.height,a.requested);ray.geometry.attributes.position.needsUpdate=true
 $('goalOut').textContent=$('goal').value+' mm'
 $('status').textContent='DEPTH '+Math.round(a.actual*1000)+' mm   /   '+(a.shortfall>.002?Math.round(a.shortfall*1000)+' mm SHORT':'ON PATH')
 renderer.render(scene,camera);dirty=false
}
function play(p){playing=p;$('play').textContent=p?'Pause':'Play'}
function tick(t){
 if(playing){phase=(phase+Math.min(.1,(t-last)/1000)/4)%1;$('time').value=phase*1000;dirty=true}
 if(dirty)render();last=t;requestAnimationFrame(tick)
}
$('play').onclick=()=>play(!playing)
$('time').oninput=()=>{play(false);phase=+$('time').value/1000;dirty=true}
$('far').onclick=()=>{$('time').value=500;$('time').oninput()}
$('goal').oninput=()=>{dirty=true}
for(const id of ['arms','width'])$(id).onchange=update
$('physique').onchange=update
$('episode').onchange=()=>{overrides={};update()}
for(const id of ['tuck','reserve'])$(id).oninput=()=>{overrides[id]=+$(id).value/100;update()}
$('inherit').onclick=()=>{overrides={};update()}
$('reset').onclick=()=>{$('physique').value='athletic';$('arms').value=$('width').value=100;$('goal').value=660;$('episode').value=13;$('episode').onchange();$('body').onclick();$('far').onclick();if(mono)$('clay').onclick();if(rigOn)$('rig').onclick()}
$('rig').onclick=()=>{$('rig').setAttribute('aria-pressed',rigOn=!rigOn);dirty=true}
$('clay').onclick=()=>{$('clay').setAttribute('aria-pressed',mono=!mono);dirty=true}
for(let [id,x,y,z,h] of [['body',.86,.13,1,.82],['portrait',.42,.065,2.65,1.389],['side',1.57,.03,1,.82]])$(id).onclick=()=>{angle=x;pitch=y;zoom=z;aim=h;cameraSet()}
let drag=null
$('view').onpointerdown=e=>{drag=[e.clientX,e.clientY];$('view').setPointerCapture(e.pointerId)}
$('view').onpointermove=e=>{if(!drag)return;angle-=(e.clientX-drag[0])*.01;pitch=clamp(pitch+(e.clientY-drag[1])*.008,-.44,1);drag=[e.clientX,e.clientY];cameraSet()}
$('view').onlostpointercapture=()=>drag=null
$('view').onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-.001*e.deltaY),.72,4);cameraSet()}
function save(file,data){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
$('save').onclick=()=>{save('Iva-18.glb',executor.exportGLB(+$('goal').value/1000));dirty=true}
$('json').onclick=()=>save('Iva-18.json',JSON.stringify({traits,compiled:avatar.record,distance:+$('goal').value/1000},null,2))
window.onresize=cameraSet;update();cameraSet();render();$('msg').remove();requestAnimationFrame(tick)
